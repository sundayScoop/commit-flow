# Build from the repo root. Ork.Forseti.Sdk isn't published as a package, so its build output is passed in as "ork":
#   docker build -f src/CommitFlow.Server/Dockerfile -t commitflow-server \
#     --build-context ork=$HOME/project/ork/Ork.Forseti.Sdk/bin/Debug/net10.0 .

FROM mcr.microsoft.com/dotnet/sdk:10.0-alpine AS build
# The server build also builds the React app
RUN apk add --no-cache nodejs npm
WORKDIR /repo
# Where CommitFlow.Core's HintPath resolves to
COPY --from=ork Ork.Forseti.Sdk.dll /project/ork/Ork.Forseti.Sdk/bin/Debug/net10.0/
COPY src src
RUN dotnet publish src/CommitFlow.Server -c Release -o /app -p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine
COPY --from=build /app /app
# The SQLite database and Tide identity files are written to the working directory
RUN install -d -o app /data
WORKDIR /data
VOLUME /data
ENV ASPNETCORE_CONTENTROOT=/app
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet", "/app/CommitFlow.Server.dll"]
