import logging

from django.apps import AppConfig
from django.db.models.signals import post_migrate


logger = logging.getLogger(__name__)


class AuthenticationConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "authentication"

    def ready(self):
        from .utils import ensure_default_roles

        def _create_roles(**kwargs):
            try:
                ensure_default_roles()
            except Exception:  # pragma: no cover - defensive logging only
                logger.exception("Failed to ensure default roles after migrate")

        post_migrate.connect(
            _create_roles,
            sender=self,
            dispatch_uid="authentication.ensure_default_roles",
        )
