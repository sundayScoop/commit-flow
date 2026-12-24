# TideCloak for development, with the commitflow realm baked in. Build from the repo root (see compose.yaml).
#
# The realm is imported on startup, only if the database doesn't have it yet: after changing the JSON, start with an
# empty database to see the change. It has a well-known admin password, so don't deploy this image.
FROM tideorg/tidecloak-dev:latest

USER root
# The base image's sample realm, which anyone can register in
RUN rm /opt/keycloak/data/import/myrealm-realm.json \
    # A volume mounted here takes this owner; without it, TideCloak couldn't write its database
    && install -d -o 1000 -g 0 -m 0775 /opt/keycloak/data/h2
# Only the realm: the other files in importConfigs are single clients, which can't be imported on startup
COPY --chown=1000:0 --chmod=0444 importConfigs/commitflow-realm.json /opt/keycloak/data/import/
USER 1000
