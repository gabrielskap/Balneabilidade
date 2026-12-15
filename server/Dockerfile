FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY server/Domain/Domain.csproj server/Domain/
COPY server/Application/Application.csproj server/Application/
COPY server/Infrastructure/Infrastructure.csproj server/Infrastructure/
COPY server/Web.Api/Web.Api.csproj server/Web.Api/
RUN dotnet restore server/Web.Api/Web.Api.csproj
COPY server/ server/
RUN dotnet publish server/Web.Api/Web.Api.csproj --no-restore -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build /out .
RUN mkdir /data && chown app:app /data
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet", "Web.Api.dll"]
