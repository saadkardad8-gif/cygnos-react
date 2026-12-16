/* =====================================================================================
   CYGNOS – base de données SQL Server « cygnos_bastion »
   À exécuter UNE fois par un administrateur du serveur SQL (sqlcmd -E -b -i 01-base-et-schema.sql).
   Rejouable sans risque : rien n'est supprimé, tout est créé seulement s'il manque.
   ===================================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

IF DB_ID(N'cygnos_bastion') IS NULL
BEGIN
  CREATE DATABASE cygnos_bastion COLLATE French_100_CI_AS;   -- insensible à la casse, sensible aux accents
END
GO
ALTER DATABASE cygnos_bastion SET RECOVERY FULL;
ALTER DATABASE cygnos_bastion SET PAGE_VERIFY CHECKSUM;              -- détecte la corruption des pages
ALTER DATABASE cygnos_bastion SET ALLOW_SNAPSHOT_ISOLATION OFF;
ALTER DATABASE cygnos_bastion SET TRUSTWORTHY OFF;                   -- pas d'élévation de privilèges par la base
ALTER DATABASE cygnos_bastion SET DB_CHAINING OFF;
ALTER DATABASE cygnos_bastion SET PARAMETERIZATION FORCED;           -- requêtes toujours paramétrées côté moteur aussi
GO
USE cygnos_bastion;
GO

/* ---------- Référentiel ---------- */
IF OBJECT_ID(N'dbo.domaines') IS NULL
  CREATE TABLE dbo.domaines (
    id      NVARCHAR(40)  NOT NULL CONSTRAINT pk_domaines PRIMARY KEY,
    libelle NVARCHAR(80)  NOT NULL,
    titre   NVARCHAR(160) NOT NULL
  );
GO
MERGE dbo.domaines AS c USING (VALUES
  (N'pentest',    N'Hacking éthique',  N'Hacking éthique et tests d’intrusion'),
  (N'reseau',     N'Sécurité réseau',  N'Sécurité des réseaux'),
  (N'crypto',     N'Cryptographie',    N'Cryptographie'),
  (N'web',        N'Sécurité web',     N'Sécurité des applications web'),
  (N'forensique', N'Forensique',       N'Forensique numérique'),
  (N'osint',      N'OSINT',            N'OSINT et renseignement'),
  (N'reverse',    N'Rétro-ingénierie', N'Rétro-ingénierie et analyse de malwares')
) AS s (id, libelle, titre) ON c.id = s.id
WHEN NOT MATCHED THEN INSERT (id, libelle, titre) VALUES (s.id, s.libelle, s.titre);
GO

/* ---------- Le bureau et ses comptes ---------- */
IF OBJECT_ID(N'dbo.equipe') IS NULL
  CREATE TABLE dbo.equipe (
    id           NVARCHAR(36)  NOT NULL CONSTRAINT pk_equipe PRIMARY KEY,
    nom          NVARCHAR(120) NOT NULL CONSTRAINT df_equipe_nom DEFAULT N'',
    prenom       NVARCHAR(40)  NOT NULL CONSTRAINT df_equipe_prenom DEFAULT N'',
    role         NVARCHAR(80)  NOT NULL,
    ordre        INT           NOT NULL CONSTRAINT df_equipe_ordre DEFAULT 0,
    email        NVARCHAR(120) NOT NULL CONSTRAINT df_equipe_email DEFAULT N'',
    presentation NVARCHAR(300) NOT NULL CONSTRAINT df_equipe_pres DEFAULT N''
  );
GO
IF OBJECT_ID(N'dbo.comptes_admin') IS NULL
  CREATE TABLE dbo.comptes_admin (
    id              NVARCHAR(36)  NOT NULL CONSTRAINT pk_comptes PRIMARY KEY,
    membre_id       NVARCHAR(36)  NULL CONSTRAINT fk_comptes_membre REFERENCES dbo.equipe(id) ON DELETE SET NULL,
    identifiant     NVARCHAR(120) NOT NULL CONSTRAINT uq_comptes_identifiant UNIQUE,
    nom             NVARCHAR(120) NOT NULL,
    fonction        NVARCHAR(80)  NOT NULL CONSTRAINT df_comptes_fonction DEFAULT N'',
    email           NVARCHAR(254) NOT NULL CONSTRAINT uq_comptes_email UNIQUE,
    sel             CHAR(32)      NOT NULL,                       -- sel scrypt propre au compte (hexadécimal)
    empreinte       CHAR(128)     NOT NULL,                       -- scrypt N=32768, r=8, p=1, 64 octets : jamais le mot de passe
    cree_le         DATETIME2(3)  NOT NULL CONSTRAINT df_comptes_cree DEFAULT SYSUTCDATETIME(),
    role_acces      VARCHAR(12)   NOT NULL CONSTRAINT df_comptes_role DEFAULT 'membre',
    version_session INT           NOT NULL CONSTRAINT df_comptes_version DEFAULT 0,   -- l'augmenter déconnecte toutes les sessions
    totp_secret     NVARCHAR(400) NOT NULL CONSTRAINT df_comptes_totp DEFAULT N'',     -- chiffré (AES-256-GCM)
    totp_actif      BIT           NOT NULL CONSTRAINT df_comptes_totp_actif DEFAULT 0,
    totp_pas        BIGINT        NOT NULL CONSTRAINT df_comptes_totp_pas DEFAULT 0,   -- dernier code accepté : un code ne sert qu'une fois
    CONSTRAINT ck_comptes_role CHECK (role_acces IN ('president','encadrant','webmaster','chef_ctf','membre'))
  );
GO
IF OBJECT_ID(N'dbo.codes_secours') IS NULL
  CREATE TABLE dbo.codes_secours (
    compte_id NVARCHAR(36) NOT NULL CONSTRAINT fk_secours_compte REFERENCES dbo.comptes_admin(id) ON DELETE CASCADE,
    empreinte CHAR(64)     NOT NULL,                              -- seule l'empreinte est conservée
    CONSTRAINT pk_codes_secours PRIMARY KEY (compte_id, empreinte)
  );
GO

/* ---------- Candidatures (données personnelles chiffrées par l'application) ---------- */
IF OBJECT_ID(N'dbo.candidatures') IS NULL
  CREATE TABLE dbo.candidatures (
    id              NVARCHAR(36)   NOT NULL CONSTRAINT pk_candidatures PRIMARY KEY,
    cree_le         DATETIME2(3)   NOT NULL CONSTRAINT df_cand_cree DEFAULT SYSUTCDATETIME(),
    statut          VARCHAR(10)    NOT NULL CONSTRAINT df_cand_statut DEFAULT 'nouvelle',
    statut_le       DATETIME2(3)   NOT NULL CONSTRAINT df_cand_statut_le DEFAULT SYSUTCDATETIME(),
    nom             NVARCHAR(600)  NOT NULL,                      -- chiffré
    email           NVARCHAR(800)  NOT NULL,                      -- chiffré
    telephone       NVARCHAR(400)  NOT NULL,                      -- chiffré
    email_idx       CHAR(64)       NOT NULL CONSTRAINT uq_cand_email UNIQUE,   -- HMAC de l'e-mail : doublons sans e-mail en clair
    campus          NVARCHAR(40)   NOT NULL,
    filiere         NVARCHAR(80)   NOT NULL,
    annee           NVARCHAR(20)   NOT NULL,
    niveau          VARCHAR(20)    NOT NULL,
    motivation      NVARCHAR(max)  NOT NULL,                      -- chiffré
    consentement_le DATETIME2(3)   NOT NULL,
    CONSTRAINT ck_cand_statut CHECK (statut IN ('nouvelle','en_cours','acceptee','refusee')),
    CONSTRAINT ck_cand_niveau CHECK (niveau IN ('debutant','intermediaire','avance'))
  );
GO
IF OBJECT_ID(N'dbo.candidature_domaines') IS NULL
  CREATE TABLE dbo.candidature_domaines (
    candidature_id NVARCHAR(36) NOT NULL CONSTRAINT fk_cd_cand REFERENCES dbo.candidatures(id) ON DELETE CASCADE,
    domaine_id     NVARCHAR(40) NOT NULL CONSTRAINT fk_cd_dom  REFERENCES dbo.domaines(id),
    CONSTRAINT pk_candidature_domaines PRIMARY KEY (candidature_id, domaine_id)
  );
GO

/* ---------- Contenu public ---------- */
IF OBJECT_ID(N'dbo.evenements') IS NULL
  CREATE TABLE dbo.evenements (
    id          NVARCHAR(36)  NOT NULL CONSTRAINT pk_evenements PRIMARY KEY,
    titre       NVARCHAR(120) NOT NULL,
    type        NVARCHAR(30)  NOT NULL,
    date        VARCHAR(10)   NOT NULL CONSTRAINT df_evt_date DEFAULT '',
    lieu        NVARCHAR(80)  NOT NULL CONSTRAINT df_evt_lieu DEFAULT N'',
    description NVARCHAR(300) NOT NULL CONSTRAINT df_evt_desc DEFAULT N'',
    places      INT           NOT NULL CONSTRAINT df_evt_places DEFAULT 0,
    CONSTRAINT ck_evt_places CHECK (places BETWEEN 0 AND 500),
    CONSTRAINT ck_evt_date CHECK (date = '' OR date LIKE '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]')
  );
GO
IF OBJECT_ID(N'dbo.actualites') IS NULL
  CREATE TABLE dbo.actualites (
    id      NVARCHAR(36)   NOT NULL CONSTRAINT pk_actualites PRIMARY KEY,
    titre   NVARCHAR(120)  NOT NULL,
    contenu NVARCHAR(2000) NOT NULL,
    publie  BIT            NOT NULL CONSTRAINT df_actu_publie DEFAULT 1,
    cree_le DATETIME2(3)   NOT NULL CONSTRAINT df_actu_cree DEFAULT SYSUTCDATETIME(),
    auteur  NVARCHAR(120)  NOT NULL CONSTRAINT df_actu_auteur DEFAULT N''
  );
GO
IF OBJECT_ID(N'dbo.ressources') IS NULL
  CREATE TABLE dbo.ressources (
    id          NVARCHAR(36)  NOT NULL CONSTRAINT pk_ressources PRIMARY KEY,
    titre       NVARCHAR(120) NOT NULL,
    url         NVARCHAR(300) NOT NULL,
    categorie   NVARCHAR(40)  NOT NULL CONSTRAINT fk_ress_dom REFERENCES dbo.domaines(id),
    type        NVARCHAR(30)  NOT NULL,
    niveau      VARCHAR(20)   NOT NULL,
    description NVARCHAR(240) NOT NULL CONSTRAINT df_ress_desc DEFAULT N'',
    cree_le     DATETIME2(3)  NOT NULL CONSTRAINT df_ress_cree DEFAULT SYSUTCDATETIME(),
    CONSTRAINT ck_ress_url CHECK (url LIKE 'https://%' OR url LIKE 'http://%')
  );
GO
IF OBJECT_ID(N'dbo.messages_contact') IS NULL
  CREATE TABLE dbo.messages_contact (
    id      NVARCHAR(36)  NOT NULL CONSTRAINT pk_messages PRIMARY KEY,
    cree_le DATETIME2(3)  NOT NULL CONSTRAINT df_msg_cree DEFAULT SYSUTCDATETIME(),
    nom     NVARCHAR(600) NOT NULL,                               -- chiffré
    email   NVARCHAR(800) NOT NULL,                               -- chiffré
    sujet   NVARCHAR(900) NOT NULL,                               -- chiffré
    message NVARCHAR(max) NOT NULL,                               -- chiffré
    lu      BIT           NOT NULL CONSTRAINT df_msg_lu DEFAULT 0
  );
GO

/* ---------- Chasse au flag : classement public (pseudo seulement, aucune donnée personnelle) ---------- */
IF OBJECT_ID(N'dbo.chasse_joueurs') IS NULL
  CREATE TABLE dbo.chasse_joueurs (
    id       NVARCHAR(36) NOT NULL CONSTRAINT pk_chasse PRIMARY KEY,
    pseudo   NVARCHAR(20) NOT NULL CONSTRAINT uq_chasse_pseudo UNIQUE,
    nb       INT          NOT NULL,
    cree_le  DATETIME2(3) NOT NULL CONSTRAINT df_chasse_cree DEFAULT SYSUTCDATETIME(),
    maj_le   DATETIME2(3) NOT NULL CONSTRAINT df_chasse_maj DEFAULT SYSUTCDATETIME(),
    CONSTRAINT ck_chasse_nb CHECK (nb BETWEEN 0 AND 20),
    CONSTRAINT ck_chasse_pseudo CHECK (LEN(pseudo) BETWEEN 3 AND 20)
  );
GO

/* ---------- Journal de sécurité : ajout seul, chaque ligne est signée (HMAC) et chaînée à la précédente ---------- */
IF OBJECT_ID(N'dbo.journal_audit') IS NULL
  CREATE TABLE dbo.journal_audit (
    seq            INT           NOT NULL CONSTRAINT pk_journal PRIMARY KEY,
    cree_le        VARCHAR(30)   NOT NULL,                        -- texte ISO 8601 : il fait partie de la signature
    acteur         NVARCHAR(80)  NOT NULL,
    action         NVARCHAR(80)  NOT NULL,
    cible          NVARCHAR(200) NOT NULL CONSTRAINT df_journal_cible DEFAULT N'',
    ip_cle         CHAR(32)      NOT NULL CONSTRAINT df_journal_ip DEFAULT '',   -- empreinte à clé de l'IP, jamais l'IP
    signature_prec CHAR(64)      NOT NULL,
    signature      CHAR(64)      NOT NULL
  );
GO
CREATE OR ALTER TRIGGER dbo.tr_journal_sans_modification ON dbo.journal_audit INSTEAD OF UPDATE, DELETE AS
BEGIN
  SET NOCOUNT ON;
  RAISERROR (N'journal_audit : ajout seul, modification et suppression interdites.', 16, 1);
  IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
END
GO

/* ---------- Blocage des attaques par essais répétés (clés = empreintes, jamais d'adresse IP en clair) ---------- */
IF OBJECT_ID(N'dbo.echecs_connexion') IS NULL
BEGIN
  CREATE TABLE dbo.echecs_connexion (
    id    BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_echecs PRIMARY KEY,
    cle   CHAR(32) NOT NULL,
    quand BIGINT   NOT NULL                                      -- secondes Unix
  );
  CREATE INDEX idx_echecs_connexion ON dbo.echecs_connexion (cle, quand);
END
GO
IF OBJECT_ID(N'dbo.limites') IS NULL
  CREATE TABLE dbo.limites (
    cle   CHAR(32) NOT NULL CONSTRAINT pk_limites PRIMARY KEY,
    n     INT      NOT NULL,
    debut BIGINT   NOT NULL                                      -- millisecondes Unix
  );
GO
IF OBJECT_ID(N'dbo.visites') IS NULL
  CREATE TABLE dbo.visites (jour VARCHAR(10) NOT NULL CONSTRAINT pk_visites PRIMARY KEY, nb INT NOT NULL CONSTRAINT df_visites DEFAULT 0);
GO

/* ---------- Une candidature ne peut plus changer d'identité ni de date ; un message n'est plus modifiable sauf « lu » ---------- */
CREATE OR ALTER TRIGGER dbo.tr_candidatures_champs_fixes ON dbo.candidatures AFTER UPDATE AS
BEGIN
  SET NOCOUNT ON;
  IF UPDATE(id) OR UPDATE(cree_le) OR UPDATE(email_idx) OR UPDATE(consentement_le)
  BEGIN
    RAISERROR (N'candidatures : ce champ ne peut pas être modifié.', 16, 1);
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
  END
END
GO
CREATE OR ALTER TRIGGER dbo.tr_messages_champs_fixes ON dbo.messages_contact AFTER UPDATE AS
BEGIN
  SET NOCOUNT ON;
  IF UPDATE(id) OR UPDATE(cree_le) OR UPDATE(nom) OR UPDATE(email) OR UPDATE(sujet) OR UPDATE(message)
  BEGIN
    RAISERROR (N'messages_contact : seul le statut « lu » peut être modifié.', 16, 1);
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
  END
END
GO
PRINT N'Schéma cygnos_bastion prêt.';
GO
