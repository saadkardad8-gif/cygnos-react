/* =====================================================================================
   CYGNOS – sécurité de la base : un compte applicatif aux droits minimaux.
   À exécuter après 01-base-et-schema.sql par un administrateur SQL :
     sqlcmd -E -b -i 02-securite.sql          (la variable d'environnement CYGNOS_API_MDP contient le mot de passe)
   Le mot de passe n'est écrit dans aucun fichier SQL : il vient de l'environnement ($(CYGNOS_API_MDP)).
   ===================================================================================== */
SET NOCOUNT ON;
GO
USE master;
GO
IF SUSER_ID(N'cygnos_api') IS NULL
  CREATE LOGIN cygnos_api WITH PASSWORD = N'$(CYGNOS_API_MDP)', CHECK_POLICY = ON, CHECK_EXPIRATION = OFF,
    DEFAULT_DATABASE = cygnos_bastion, DEFAULT_LANGUAGE = us_english;
ELSE
  ALTER LOGIN cygnos_api WITH PASSWORD = N'$(CYGNOS_API_MDP)';
GO
USE cygnos_bastion;
GO
IF USER_ID(N'cygnos_api') IS NULL CREATE USER cygnos_api FOR LOGIN cygnos_api WITH DEFAULT_SCHEMA = dbo;
GO
/* Aucun rôle large (db_datareader, db_owner…) : uniquement ce dont l'API a besoin, table par table. */
DECLARE @t TABLE (nom sysname);
INSERT @t VALUES (N'equipe'),(N'comptes_admin'),(N'codes_secours'),(N'candidatures'),(N'candidature_domaines'),(N'evenements'),
  (N'actualites'),(N'ressources'),(N'messages_contact'),(N'chasse_joueurs'),(N'echecs_connexion'),(N'limites'),(N'visites');
DECLARE @n sysname, @sql nvarchar(400);
DECLARE c CURSOR LOCAL FAST_FORWARD FOR SELECT nom FROM @t;
OPEN c; FETCH NEXT FROM c INTO @n;
WHILE @@FETCH_STATUS = 0
BEGIN
  SET @sql = N'GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.' + QUOTENAME(@n) + N' TO cygnos_api;';
  EXEC (@sql);
  FETCH NEXT FROM c INTO @n;
END
CLOSE c; DEALLOCATE c;
GRANT SELECT ON dbo.domaines TO cygnos_api;                         -- référentiel : lecture seule
GRANT SELECT, INSERT ON dbo.journal_audit TO cygnos_api;            -- journal : ajout seul
DENY UPDATE, DELETE ON dbo.journal_audit TO cygnos_api;             -- (le déclencheur INSTEAD OF le refuse aussi)
DENY ALTER ANY USER, CREATE TABLE, CREATE PROCEDURE, CREATE VIEW, ALTER ANY SCHEMA, VIEW ANY DEFINITION TO cygnos_api;
GO
PRINT N'Compte cygnos_api créé avec les droits minimaux.';
GO
