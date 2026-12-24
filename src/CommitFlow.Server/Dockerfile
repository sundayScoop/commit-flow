# Build from the repo root:
#   docker build -f src/CommitFlow.Server/Dockerfile -t commitflow-server .

FROM mcr.microsoft.com/dotnet/sdk:10.0-alpine AS build
# The server build also builds the React app
RUN apk add --no-cache nodejs npm
WORKDIR /repo
# Packages get their own layer, so only a change to these files installs them again
COPY src/CommitFlow.Core/*.csproj src/CommitFlow.Core/
COPY src/CommitFlow.Server/*.csproj src/CommitFlow.Server/
COPY src/CommitFlow.Server.Ui/*.esproj src/CommitFlow.Server.Ui/package*.json src/CommitFlow.Server.Ui/
RUN dotnet restore src/CommitFlow.Server && npm ci --prefix src/CommitFlow.Server.Ui
COPY src src
RUN dotnet publish src/CommitFlow.Server -c Release -o /app --no-restore -p:UseAppHost=false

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
