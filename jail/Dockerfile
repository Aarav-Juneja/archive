FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y bash coreutils

RUN useradd -m -s /bin/rbash testuser \
    && mkdir -p /home/testuser/rbin \
    && ln -s /bin/ls /home/testuser/rbin/ls \
    && ln -s /bin/echo /home/testuser/rbin/echo \
    && echo 'PATH=$HOME/rbin' > /home/testuser/.profile \
    && echo 'readonly PATH' >> /home/testuser/.profile \
    && echo 'readonly HOME' >> /home/testuser/.profile \
    && chown -R testuser:testuser /home/testuser \
    && echo "AVHS{Flag}" > /flag.txt

USER testuser
WORKDIR /home/testuser

CMD ["rbash"]

