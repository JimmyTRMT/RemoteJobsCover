# Extension Chrome de pré-remplissage

Installation en mode développeur :
1. Ouvrir `chrome://extensions` et activer le mode développeur.
2. Cliquer sur « Charger l'extension non empaquetée » et choisir ce dossier `extension/`.
3. Dans les options de l'extension, importer le fichier exporté depuis la page *Mon profil* du site, et éventuellement ton CV en PDF.

Ensuite, sur une page de candidature (Greenhouse, Lever, Ashby, Workable, Workday, SmartRecruiters, Recruitee, Breezy, Teamtailor), clique sur l'icône puis sur « Pré-remplir ce formulaire ». Les champs remplis sont entourés en vert.

Côté sécurité, le script n'est injecté qu'au clic, jamais en permanence. Il ne clique pas sur « Envoyer », laisse les cases à cocher tranquilles et saute les champs mot de passe, carte bancaire, IBAN, etc. Les données restent dans `chrome.storage.local`, sur ta machine.
