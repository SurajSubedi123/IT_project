from django.db import migrations


def add_scenarios(apps, schema_editor):
    Scenario = apps.get_model("training", "Scenario")
    Scenario.objects.bulk_create([
        Scenario(
            slug="network", name="Network connectivity", issue="No network access",
            symptom="The workstation cannot reach the default gateway.",
            devices="PC, switch, router", skills="ipconfig, ping", priority="High",
        ),
        Scenario(
            slug="dns", name="DNS resolution", issue="DNS resolution failure",
            symptom="Websites fail to open by name, but an IP address may be reachable.",
            devices="PC, DNS server", skills="nslookup, ping", priority="Medium",
        ),
        Scenario(
            slug="dhcp", name="DHCP configuration", issue="DHCP address unavailable",
            symptom="The workstation cannot obtain a valid network address.",
            devices="PC, DHCP server, router", skills="ipconfig /all, DHCP lease renewal",
            priority="Medium",
        ),
        Scenario(
            slug="cable", name="Physical cable and link", issue="Cable disconnected",
            symptom="A desktop has no wired Ethernet connection after moving desks.",
            devices="PC, Ethernet cable, switch", skills="ipconfig, link status",
            priority="Low",
        ),
    ])


class Migration(migrations.Migration):
    dependencies = [("training", "0001_initial")]
    operations = [migrations.RunPython(add_scenarios, migrations.RunPython.noop)]
