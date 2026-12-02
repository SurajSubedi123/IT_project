from django.conf import settings
from django.db import models
from django.utils import timezone


class Scenario(models.Model):
    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=80)
    issue = models.CharField(max_length=100)
    symptom = models.CharField(max_length=240)
    devices = models.CharField(max_length=100)
    skills = models.CharField(max_length=100)
    priority = models.CharField(max_length=10)


class Ticket(models.Model):
    OPEN = "Open"
    ACTIVE = "In Progress"
    DRAFT = "Saved Draft"
    RESOLVED = "Resolved"

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    scenario = models.ForeignKey(Scenario, on_delete=models.PROTECT)
    status = models.CharField(
        max_length=15,
        choices=[(status, status) for status in (OPEN, ACTIVE, DRAFT, RESOLVED)],
        default=OPEN,
    )
    repaired = models.BooleanField(default=False)
    title = models.CharField(max_length=100, blank=True)
    symptoms = models.TextField(blank=True)
    affected_device = models.CharField(max_length=100, blank=True)
    priority = models.CharField(max_length=10, blank=True)
    notes = models.TextField(blank=True)
    observations = models.TextField(blank=True)
    evidence = models.TextField(blank=True)
    resolution_note = models.TextField(blank=True)
    updated_at = models.DateTimeField(default=timezone.now)


class CommandLog(models.Model):
    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE, related_name="logs")
    device = models.CharField(max_length=20)
    command = models.CharField(max_length=80)
    output = models.TextField()
    after_repair = models.BooleanField(default=False)

    class Meta:
        ordering = ["id"]
