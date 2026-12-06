# Multi-stage build: SDK builds the API, ASP.NET runtime runs it.
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY Veloce.sln ./
COPY src/Veloce.Domain/Veloce.Domain.csproj src/Veloce.Domain/
COPY src/Veloce.Application/Veloce.Application.csproj src/Veloce.Application/
COPY src/Veloce.Infrastructure/Veloce.Infrastructure.csproj src/Veloce.Infrastructure/
COPY src/Veloce.Api/Veloce.Api.csproj src/Veloce.Api/
RUN dotnet restore
COPY src/ src/
COPY tests/ tests/
RUN dotnet build -c Release --no-restore
RUN dotnet test tests/Veloce.Tests/Veloce.Tests.csproj -c Release --no-build
RUN dotnet publish src/Veloce.Api/Veloce.Api.csproj -c Release --no-build -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .
# SQLite file lives next to the exe (veloce.db); override with
# Database__Provider=SqlServer to use the sqlserver service below.
ENV ASPNETCORE_URLS=http://+:5000
EXPOSE 5000
ENTRYPOINT ["dotnet", "Veloce.Api.dll"]
