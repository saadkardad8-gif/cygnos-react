/* =====================================================================================
   OPTIONNEL – chiffrement transparent de la base (TDE) : les fichiers .mdf/.ldf et les sauvegardes
   deviennent illisibles sans le certificat. Disponible en éditions Standard (2019+), Enterprise et Developer ;
   PAS en Express. Les données personnelles sont déjà chiffrées par l'application (AES-256-GCM) : TDE s'y ajoute.
   !! Sauvegardez le certificat ET sa clé privée hors du serveur (clé USB, coffre), sinon la base est perdue.
   ===================================================================================== */
USE master;
GO
IF NOT EXISTS (SELECT 1 FROM sys.symmetric_keys WHERE name = '##MS_DatabaseMasterKey##')
  CREATE MASTER KEY ENCRYPTION BY PASSWORD = N'$(CYGNOS_TDE_MDP)';
GO
IF CERT_ID(N'cert_cygnos_tde') IS NULL CREATE CERTIFICATE cert_cygnos_tde WITH SUBJECT = N'CYGNOS TDE';
GO
BACKUP CERTIFICATE cert_cygnos_tde TO FILE = N'$(CYGNOS_TDE_DOSSIER)\cert_cygnos_tde.cer'
  WITH PRIVATE KEY (FILE = N'$(CYGNOS_TDE_DOSSIER)\cert_cygnos_tde.pvk', ENCRYPTION BY PASSWORD = N'$(CYGNOS_TDE_MDP)');
GO
USE cygnos_bastion;
GO
IF NOT EXISTS (SELECT 1 FROM sys.dm_database_encryption_keys WHERE database_id = DB_ID())
  CREATE DATABASE ENCRYPTION KEY WITH ALGORITHM = AES_256 ENCRYPTION BY SERVER CERTIFICATE cert_cygnos_tde;
GO
ALTER DATABASE cygnos_bastion SET ENCRYPTION ON;
GO
