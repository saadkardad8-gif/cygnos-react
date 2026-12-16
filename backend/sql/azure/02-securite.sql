/* =====================================================================================
   CYGNOS - compte applicatif aux droits minimaux pour AZURE SQL DATABASE.
   Utilisateur « contenu » dans la base (pas de login serveur) : le mot de passe vient de $(CYGNOS_API_MDP).
   ===================================================================================== */
SET NOCOUNT ON;
GO
IF USER_ID(N'cygnos_api') IS NULL CREATE USER cygnos_api WITH PASSWORD = N'$(CYGNOS_API_MDP)', DEFAULT_SCHEMA = dbo;
ELSE ALTER USER cygnos_api WITH PASSWORD = N'$(CYGNOS_API_MDP)';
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
DENY ALTER ANY USER, CREATE TABLE, CREATE PROCEDURE, CREATE VIEW, ALTER ANY SCHEMA TO cygnos_api;
GO
PRINT N'Compte cygnos_api créé avec les droits minimaux.';
GO
