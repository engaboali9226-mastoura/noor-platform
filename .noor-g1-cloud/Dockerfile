FROM docker.io/library/postgres@sha256:a14efa697bb582f59212a4f2005ba9429e8d5d1211c0473420c5355b81413006
RUN --network=none --mount=type=bind,source=patch-2.8.1-r0.apk,target=/tmp/patch-2.8.1-r0.apk \
    printf '%s  %s\n' a4e3a6d2c33d4604ac5939f4d993e857cd383b85b91c28861539028d1a2ac3e2 /tmp/patch-2.8.1-r0.apk | sha256sum -c - \
    && apk verify /tmp/patch-2.8.1-r0.apk \
    && apk --no-logfile --no-network --no-cache --repositories-file /dev/null add /tmp/patch-2.8.1-r0.apk
