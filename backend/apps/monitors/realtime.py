from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

def broadcast_monitor_update(monitor, success, status_code, response_time_ms, error):
    layer = get_channel_layer()
    async_to_sync(layer.group_send)(
        f"user_{monitor.owner_id}",
        {
            "type": "monitor.update",
            "data": {
                "monitor_id": monitor.id,
                "status": monitor.current_status,
                "is_success": success,
                "status_code": status_code,
                "response_time_ms": response_time_ms,
                "error": error,
                "consecutive_failures": monitor.consecutive_failures,
            },
        },
    )