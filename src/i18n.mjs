export const languages = ['en', 'fr', 'es'];

const strings = {
  en: {
    open: 'Open export', welcome: 'Open conversations',
    instructions: 'Select conversations.json or drop it into this window. If you received a ZIP file, extract it first.',
    choose: 'Choose JSON', privacy: 'Local, offline viewing', conversation: 'conversation', message: 'message',
    conversations: 'Conversations', search: 'Search conversations', placeholder: 'Title or keyword',
    export: 'Export conversation', txt: 'Export TXT', md: 'Export MD',
    noResults: 'No conversations match your search.', emptyChat: 'This conversation is empty.',
    emptyMessage: '[No text in this message]', untitled: 'Untitled conversation', you: 'You',
    fileType: 'Choose conversations.json. Extract the ZIP file first if needed.', reading: 'Reading file…',
    notFound: 'No conversations found. Check that you opened the conversations JSON file.',
    invalid: 'Unable to read this JSON file. Check that the file is complete.',
    setup: 'Welcome to Claude Export Viewer', settings: 'Settings', language: 'Language', theme: 'Theme',
    limitations: 'About conversation exports',
    notice: 'This viewer shows the text available in your export. Some messages you sent or received may be incomplete, missing, or look different from the original chat. Images, original attachments, and interactive artifacts cannot be displayed.',
    acknowledge: 'I understand', finish: 'Continue', close: 'Close', system: 'System', light: 'Light', dark: 'Dark',
    useLight: 'Switch to light theme', useDark: 'Switch to dark theme', about: 'About',
    independent: 'An independent, open-source viewer for Claude exports.',
    menu: ['File', 'Edit', 'View', 'Close', 'Quit', 'Undo', 'Redo', 'Cut', 'Copy', 'Paste', 'Select All', 'Actual Size', 'Zoom In', 'Zoom Out', 'Hide', 'Hide Others', 'Show All']
  },
  fr: {
    open: 'Ouvrir un export', welcome: 'Ouvrir des conversations',
    instructions: 'Choisissez conversations.json ou glissez-le dans cette fenêtre. Si vous avez reçu un ZIP, extrayez-le d’abord.',
    choose: 'Choisir le JSON', privacy: 'Lecture locale et hors ligne', conversation: 'conversation', message: 'message',
    conversations: 'Conversations', search: 'Rechercher dans les conversations', placeholder: 'Titre ou mot-clé',
    export: 'Exporter la conversation', txt: 'Exporter TXT', md: 'Exporter MD',
    noResults: 'Aucune conversation ne correspond à la recherche.', emptyChat: 'Cette conversation est vide.',
    emptyMessage: '[Aucun texte dans ce message]', untitled: 'Conversation sans titre', you: 'Vous',
    fileType: 'Choisissez conversations.json. Extrayez le ZIP d’abord si nécessaire.', reading: 'Lecture du fichier…',
    notFound: 'Aucune conversation trouvée. Vérifiez que vous avez ouvert le JSON des conversations.',
    invalid: 'Impossible de lire ce JSON. Vérifiez que le fichier est complet.',
    setup: 'Bienvenue dans Claude Export Viewer', settings: 'Paramètres', language: 'Langue', theme: 'Thème',
    limitations: 'À propos des exports de conversations',
    notice: 'Le lecteur affiche le texte disponible dans l’export. Certains messages envoyés ou reçus peuvent être incomplets, absents ou s’afficher différemment du chat d’origine. Les images, les pièces jointes d’origine et les artefacts interactifs ne peuvent pas être affichés.',
    acknowledge: 'J’ai compris', finish: 'Continuer', close: 'Fermer', system: 'Système', light: 'Clair', dark: 'Sombre',
    useLight: 'Passer au thème clair', useDark: 'Passer au thème sombre', about: 'À propos',
    independent: 'Un lecteur indépendant et open source pour les exports Claude.',
    menu: ['Fichier', 'Édition', 'Affichage', 'Fermer', 'Quitter', 'Annuler', 'Rétablir', 'Couper', 'Copier', 'Coller', 'Tout sélectionner', 'Taille réelle', 'Agrandir', 'Réduire', 'Masquer', 'Masquer les autres', 'Tout afficher']
  },
  es: {
    open: 'Abrir exportación', welcome: 'Abrir conversaciones',
    instructions: 'Selecciona conversations.json o arrástralo a esta ventana. Si recibiste un archivo ZIP, extráelo primero.',
    choose: 'Elegir JSON', privacy: 'Lectura local y sin conexión', conversation: 'conversación', conversationsPlural: 'conversaciones', message: 'mensaje',
    conversations: 'Conversaciones', search: 'Buscar en las conversaciones', placeholder: 'Título o palabra clave',
    export: 'Exportar la conversación', txt: 'Exportar TXT', md: 'Exportar MD',
    noResults: 'Ninguna conversación coincide con la búsqueda.', emptyChat: 'Esta conversación está vacía.',
    emptyMessage: '[Este mensaje no contiene texto]', untitled: 'Conversación sin título', you: 'Tú',
    fileType: 'Elige conversations.json. Extrae el ZIP primero si es necesario.', reading: 'Leyendo el archivo…',
    notFound: 'No se encontraron conversaciones. Comprueba que abriste el JSON de las conversaciones.',
    invalid: 'No se pudo leer este JSON. Comprueba que el archivo esté completo.',
    setup: 'Te damos la bienvenida a Claude Export Viewer', settings: 'Configuración', language: 'Idioma', theme: 'Tema',
    limitations: 'Acerca de las exportaciones de conversaciones',
    notice: 'El visor muestra el texto disponible en la exportación. Algunos mensajes enviados o recibidos pueden estar incompletos, faltar o verse distintos del chat original. Las imágenes, los archivos adjuntos originales y los artefactos interactivos no se pueden mostrar.',
    acknowledge: 'Entendido', finish: 'Continuar', close: 'Cerrar', system: 'Sistema', light: 'Claro', dark: 'Oscuro',
    useLight: 'Cambiar al tema claro', useDark: 'Cambiar al tema oscuro', about: 'Acerca de',
    independent: 'Un visor independiente y de código abierto para exportaciones de Claude.',
    menu: ['Archivo', 'Edición', 'Ver', 'Cerrar', 'Salir', 'Deshacer', 'Rehacer', 'Cortar', 'Copiar', 'Pegar', 'Seleccionar todo', 'Tamaño real', 'Acercar', 'Alejar', 'Ocultar', 'Ocultar otras', 'Mostrar todo']
  }
};

export function words(language) {
  return strings[languages.includes(language) ? language : 'en'];
}

export function countLabel(count, noun, language) {
  const copy = words(language);
  const plural = noun === 'conversation' && copy.conversationsPlural;
  return count + ' ' + (count === 1 ? copy[noun] : plural || copy[noun] + 's');
}
