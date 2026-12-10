# Superset config for the local sViewer plugin test instance. Dev only.
# Loads the stock "light" dev config, then lets charts frame sViewer.

import copy

from superset_config_docker_light import *  # noqa: F401,F403

# Defaults live in superset.config, which is mid-import when this file runs;
# both names are defined well above the point where it loads us.
from superset.config import TALISMAN_CONFIG, TALISMAN_DEV_CONFIG

# Where the sViewer iframe may come from:
# - http://localhost  : this machine's nginx serving /sviewer/
# - the dev host      : same tree, exposed over HTTPS for the beta instance
SVIEWER_FRAME_SOURCES = [
    "'self'",
    "http://localhost",
    "https://maupertuis.familyds.org",
]


def _with_frame_src(talisman):
    conf = copy.deepcopy(talisman)
    conf["content_security_policy"]["frame-src"] = SVIEWER_FRAME_SOURCES
    return conf


# Debug mode uses the DEV variant; keep both in step.
TALISMAN_CONFIG = _with_frame_src(TALISMAN_CONFIG)
TALISMAN_DEV_CONFIG = _with_frame_src(TALISMAN_DEV_CONFIG)

# Language switcher with the plugin's four languages, to check its i18n.
LANGUAGES = {
    "en": {"flag": "us", "name": "English"},
    "fr": {"flag": "fr", "name": "French"},
    "es": {"flag": "es", "name": "Spanish"},
    "de": {"flag": "de", "name": "German"},
}
