PC_NAMES = {"network": "PC-01", "dns": "PC-02", "cable": "PC-03", "dhcp": "PC-04"}

GUIDANCE = {
    "network": "Check the host IP settings, local link, switch connectivity and gateway.",
    "dns": "Compare name resolution with direct IP connectivity to the gateway.",
    "cable": "Check the cable, network adapter and switch port link status.",
    "dhcp": "Check the automatic IP configuration and whether the PC receives a valid lease.",
}

VERIFICATION = {
    "network": {("PC", "ping 192.0.2.1")},
    "dns": {("PC", "nslookup example.test")},
    "cable": {("PC", "ipconfig"), ("PC", "ipconfig /all"), ("Switch-01", "show interfaces status")},
    "dhcp": {("PC", "ipconfig /all"), ("PC", "ipconfig /renew")},
}

# Each scenario has a simple fault and a matching simulated repair.
FAULTS = {
    "network": "Default gateway: 192.0.2.254 (unreachable)",
    "dns": "DNS request timed out.",
    "dhcp": "IPv4 address: 169.254.10.24\nNo DHCP lease received.",
    "cable": "Ethernet adapter: Media disconnected.",
}
FIXES = {
    "network": "Correct the default gateway",
    "dns": "Restore the DNS settings",
    "dhcp": "Renew the DHCP lease",
    "cable": "Reconnect the Ethernet cable",
}
DIAGNOSTICS = {
    "network": {("PC", "ipconfig"), ("PC", "ipconfig /all"), ("PC", "ping 192.0.2.1")},
    "dns": {("PC", "ipconfig /all"), ("PC", "nslookup example.test")},
    "dhcp": {("PC", "ipconfig"), ("PC", "ipconfig /all")},
    "cable": {("PC", "ipconfig"), ("PC", "ipconfig /all"), ("Switch-01", "show interfaces status")},
}
COMMANDS = {
    "PC": (
        "ipconfig", "ipconfig /all", "ipconfig /renew", "ping 192.0.2.1",
        "tracert 192.0.2.80", "nslookup example.test",
    ),
    "Switch-01": ("show interfaces status",),
    "Router-01": ("show ip interface brief",),
}


def run_command(ticket, device, command):
    if command not in COMMANDS[device]:
        return "Available commands: " + ", ".join(COMMANDS[device])

    fault = None if ticket.repaired else ticket.scenario.slug
    if device == "Switch-01":
        return "Port 1: down" if fault == "cable" else "Port 1: connected"
    if device == "Router-01":
        return "Gateway interface: 192.0.2.1, up"

    if command.startswith("ipconfig"):
        if fault in ("network", "dhcp", "cable"):
            return FAULTS[fault]
        address = "IPv4 address: 192.0.2.24\nDefault gateway: 192.0.2.1"
        if command == "ipconfig /all":
            dns = "192.0.2.99" if fault == "dns" else "192.0.2.53"
            return f"{address}\nDNS server: {dns}"
        return address
    if command.startswith("ping"):
        if fault in ("network", "dhcp", "cable"):
            return "Request timed out."
        return "Reply from 192.0.2.1"
    if command.startswith("tracert"):
        if fault in ("network", "dhcp", "cable"):
            return "1   *   Request timed out."
        return "1   192.0.2.1\n2   192.0.2.80\nTrace complete."
    if fault:
        return FAULTS["dns"]
    return "Name: example.test\nAddress: 192.0.2.80"


def repair_option(ticket, logs):
    diagnostics = DIAGNOSTICS[ticket.scenario.slug]
    if any((log["device"], log["command"]) in diagnostics for log in logs):
        return FIXES[ticket.scenario.slug]
    return None


def verification_test(ticket, logs):
    tests = VERIFICATION[ticket.scenario.slug]
    return any(log["after_repair"] and (log["device"], log["command"]) in tests for log in logs)
