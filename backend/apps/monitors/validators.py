import ipaddress
import socket
from urllib.parse import urlparse

from rest_framework import serializers

def validate_public_url(url):
    parsed = urlparse(url)
    if parsed.scheme not in ['http', 'https']:
        raise serializers.ValidationError("URL must start with http:// or https://")

    host = parsed.hostname
    if not host:
        raise serializers.ValidationError("Invalid URL: missing hostname")

    try:
        results = socket.getaddrinfo(host, None)
    except socket.gaierror:
        raise serializers.ValidationError("Could not resolve this domain")

    for result in results:
        ip = ipaddress.ip_address(result[4][0])
        if(
            ip.is_private or ip.is_loopback or ip.is_reserved or ip.is_multicast or ip.is_link_local
        ):
            raise serializers.ValidationError("This address is not allowed")