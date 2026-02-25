FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["UniVerse.Api.csproj", "./"]
RUN dotnet restore "UniVerse.Api.csproj"
COPY . .
RUN dotnet build "UniVerse.Api.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "UniVerse.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
EXPOSE 5000
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "UniVerse.Api.dll"]
