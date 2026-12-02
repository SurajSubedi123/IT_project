from django.urls import path

from . import views

urlpatterns = [
    path("api/session/", views.session),
    path("api/signup/", views.signup),
    path("api/login/", views.sign_in),
    path("api/logout/", views.sign_out),
    path("api/scenarios/", views.scenarios),
    path("api/tickets/", views.tickets),
    path("api/tickets/<int:ticket_id>/", views.ticket_detail),
]
