from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST, require_http_methods

from .models import CommandLog, Scenario, Ticket
from .simulation import (
    COMMANDS, GUIDANCE, PC_NAMES, VERIFICATION, repair_option, run_command, verification_test,
)


def error(message, status=400):
    return JsonResponse({"error": message}, status=status)


def csrf_failure(request, reason=""):
    return error("Refresh the page and try again.", 403)


def user_data(user):
    return {"name": user.first_name, "email": user.email}


@require_GET
@ensure_csrf_cookie
def session(request):
    user = user_data(request.user) if request.user.is_authenticated else None
    return JsonResponse({"user": user, "scenarioCount": Scenario.objects.count()})


@require_POST
def signup(request):
    name = request.POST.get("name", "").strip()
    email = request.POST.get("email", "").strip().lower()
    password = request.POST.get("password", "")
    if not name or len(name) > 150:
        return error("Enter a name between 1 and 150 characters.")
    try:
        validate_email(email)
    except ValidationError:
        return error("Enter a valid student email.")
    if len(email) > 150:
        return error("Use an email with at most 150 characters.")
    if not 8 <= len(password) <= 128:
        return error("Use a password between 8 and 128 characters.")
    if password != request.POST.get("confirmPassword"):
        return error("Passwords do not match.")

    try:
        user = User.objects.create_user(
            username=email, email=email, first_name=name, password=password,
        )
    except IntegrityError:
        return error("An account with that email already exists.", 409)
    login(request, user)
    return JsonResponse({"user": user_data(user)}, status=201)


@require_POST
def sign_in(request):
    email = request.POST.get("email", "").strip().lower()
    password = request.POST.get("password", "")
    user = authenticate(request, username=email, password=password)
    if user is None:
        return error("Email or password is incorrect.", 401)
    login(request, user)
    return JsonResponse({"user": user_data(user)})


@require_POST
def sign_out(request):
    logout(request)
    return JsonResponse({"user": None})


@require_GET
def scenarios(request):
    rows = Scenario.objects.order_by("pk").values(
        "slug", "name", "issue", "symptom", "devices", "skills", "priority",
    )
    return JsonResponse({
        "scenarios": [{**row, "defaultDevice": PC_NAMES[row["slug"]]} for row in rows],
    })


def ticket_data(ticket):
    scenario = ticket.scenario
    return {
        "id": ticket.pk,
        "issue": ticket.title or scenario.issue,
        "symptom": ticket.symptoms or scenario.symptom,
        "priority": ticket.priority or scenario.priority,
        "status": ticket.status,
        "repaired": ticket.repaired,
        "updatedAt": ticket.updated_at,
    }


@require_http_methods(["GET", "POST"])
def tickets(request):
    if not request.user.is_authenticated:
        return error("Log in to access your tickets.", 401)
    if request.method == "GET":
        rows = Ticket.objects.filter(owner=request.user).select_related("scenario")
        return JsonResponse({"tickets": [ticket_data(ticket) for ticket in rows.order_by("pk")]})

    scenario = Scenario.objects.filter(slug=request.POST.get("scenario")).first()
    if scenario is None:
        return error("Select a scenario first.")
    title = request.POST.get("title", scenario.issue).strip()
    symptoms = request.POST.get("symptoms", scenario.symptom).strip()
    affected_device = request.POST.get("affectedDevice", PC_NAMES[scenario.slug]).strip()
    priority = request.POST.get("priority", scenario.priority)
    notes = request.POST.get("notes", "").strip()
    if not (0 < len(title) <= 100 and 0 < len(symptoms) <= 2000 and 0 < len(affected_device) <= 100):
        return error("Enter an issue title, symptoms, and an affected device within the field limits.")
    if priority not in ("Low", "Medium", "High") or len(notes) > 4000:
        return error("Select a valid priority and keep notes under 4,000 characters.")
    ticket = Ticket.objects.create(
        owner=request.user, scenario=scenario, title=title, symptoms=symptoms,
        affected_device=affected_device, priority=priority, notes=notes,
    )
    return JsonResponse({"ticket": ticket_data(ticket)}, status=201)


def simulation_data(ticket):
    scenario = ticket.scenario
    logs = list(ticket.logs.values("id", "device", "command", "output", "after_repair"))
    return JsonResponse({
        "ticket": {
            **ticket_data(ticket),
            "scenario": scenario.name,
            "affectedDevice": ticket.affected_device or PC_NAMES[scenario.slug],
            "notes": ticket.notes,
            "observations": ticket.observations,
            "evidence": ticket.evidence,
            "resolutionNote": ticket.resolution_note,
        },
        "devices": {"PC": PC_NAMES[scenario.slug], "Switch-01": "Switch-01", "Router-01": "Router-01"},
        "commands": COMMANDS,
        "logs": logs,
        "guidance": GUIDANCE[scenario.slug],
        "repair": repair_option(ticket, logs),
        "verificationPassed": verification_test(ticket, logs),
        "verificationCommands": sorted(command for device, command in VERIFICATION[scenario.slug]),
    })


@require_http_methods(["GET", "POST"])
def ticket_detail(request, ticket_id):
    if not request.user.is_authenticated:
        return error("Log in to access your tickets.", 401)
    rows = Ticket.objects.filter(pk=ticket_id, owner=request.user)
    ticket = rows.select_related("scenario").first()
    if ticket is None:
        return error("Ticket not found.", 404)
    if request.method == "GET":
        return simulation_data(ticket)

    action = request.POST.get("action")
    if action == "delete":
        rows.delete()
        return JsonResponse({"deleted": True})
    if ticket.status == Ticket.RESOLVED:
        return error("This ticket is already resolved.", 409)

    editable = rows.exclude(status=Ticket.RESOLVED)
    now = timezone.now()
    if action == "run":
        device = request.POST.get("device")
        command = " ".join(request.POST.get("command", "").lower().split())
        if device not in COMMANDS or not 1 <= len(command) <= 80:
            return error("Select a device and enter a command (1 to 80 characters).")
        with transaction.atomic():
            if not editable.update(status=Ticket.ACTIVE, updated_at=now):
                return error("This ticket is closed or no longer available.", 409)
            ticket.refresh_from_db()
            CommandLog.objects.create(
                ticket=ticket, device=device, command=command,
                output=run_command(ticket, device, command), after_repair=ticket.repaired,
            )
    elif action == "repair":
        if repair_option(ticket, ticket.logs.values("device", "command")) is None:
            return error("Run a diagnostic command that shows the fault before applying a fix.")
        if not editable.update(repaired=True, status=Ticket.ACTIVE, updated_at=now):
            return error("This ticket is closed or no longer available.", 409)
    elif action in ("save", "notes"):
        notes = {
            field: request.POST[field].strip()
            for field in ("observations", "evidence") if field in request.POST
        }
        if any(len(value) > 4000 for value in notes.values()):
            return error("Keep observations and evidence within 4,000 characters each.")
        if action == "save":
            notes["status"] = Ticket.DRAFT
        if not editable.update(updated_at=now, **notes):
            return error("This ticket is closed or no longer available.", 409)
    elif action == "resume":
        if not rows.filter(status=Ticket.DRAFT).update(status=Ticket.ACTIVE, updated_at=now):
            return error("Only saved drafts can be resumed here.", 409)
    elif action == "resolve":
        note = request.POST.get("resolutionNote", "").strip()
        if not 0 < len(note) <= 4000:
            return error("Describe your fix and test in a resolution note.")
        if request.POST.get("fixed") != "on" or request.POST.get("tested") != "on":
            return error("Complete both verification checks before resolving the ticket.")
        logs = ticket.logs.values("device", "command", "after_repair")
        if not ticket.repaired or not verification_test(ticket, logs):
            return error("Apply the fix, then run a relevant diagnostic test before resolving.")
        if not editable.update(status=Ticket.RESOLVED, resolution_note=note, updated_at=now):
            return error("This ticket is already resolved.", 409)
    else:
        return error("Unknown ticket action.")

    ticket = rows.select_related("scenario").first()
    if ticket is None:
        return error("Ticket not found.", 404)
    return simulation_data(ticket)
