// Função para criar ícone da pasta amarela programaticamente
function createFolderIcon(size) {
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Limpa o canvas
  ctx.clearRect(0, 0, size, size);

  // Desenha a pasta amarela
  const folderWidth = size * 0.8;
  const folderHeight = size * 0.6;
  const x = (size - folderWidth) / 2;
  const y = size * 0.25;

  // Corpo da pasta
  ctx.fillStyle = '#FFD700'; // Dourado
  ctx.fillRect(x, y + folderHeight * 0.2, folderWidth, folderHeight * 0.8);

  // Aba da pasta
  ctx.fillStyle = '#FFC700'; // Amarelo mais escuro
  ctx.fillRect(x, y, folderWidth * 0.4, folderHeight * 0.3);

  // Contorno
  ctx.strokeStyle = '#CC9900';
  ctx.lineWidth = Math.max(1, size / 32);
  ctx.strokeRect(x, y + folderHeight * 0.2, folderWidth, folderHeight * 0.8);
  ctx.strokeRect(x, y, folderWidth * 0.4, folderHeight * 0.3);

  return canvas;
}

// Função para definir ícone programaticamente
async function setDynamicIcon() {
  try {
    const icon16 = createFolderIcon(16);
    const icon32 = createFolderIcon(32);
    const icon48 = createFolderIcon(48);
    const icon128 = createFolderIcon(128);

    await chrome.action.setIcon({
      imageData: {
        16: icon16.getContext('2d').getImageData(0, 0, 16, 16), // Acessa o imageData do canvas
        32: icon32.getContext('2d').getImageData(0, 0, 32, 32),
        48: icon48.getContext('2d').getImageData(0, 0, 48, 48),
        128: icon128.getContext('2d').getImageData(0, 0, 128, 128)
      }
    });
  } catch (error) {
    console.log('Usando ícone padrão, não foi possível criar ícone personalizado:', error);
  }
}

// Função para atualizar todas as abas do Mercado Livre com "Detalhe" ou "Mensagens"
async function refreshAllMercadoLivreTabs() {
  try {
    const tabs = await chrome.tabs.query({});

    const mlRelevantTabs = tabs.filter(tab => {
      const isMercadoLivre = tab.url && (
        tab.url.includes('mercadolivre.com.br') ||
        tab.url.includes('mercadolibre.com')
      );
      // Verifica se o título inclui "Detalhe" OU "Mensagens"
      const hasRelevantTitle = tab.title && (tab.title.includes('Detalhe') || tab.title.includes('Mensagens'));

      return isMercadoLivre && hasRelevantTitle;
    });

    // Atualiza cada aba encontrada
    const refreshPromises = mlRelevantTabs.map(tab => {
      return chrome.tabs.reload(tab.id);
    });

    await Promise.all(refreshPromises);

    return mlRelevantTabs.length;
  } catch (error) {
    console.error('Erro ao atualizar abas:', error);
    return 0;
  }
}

// Listener para mensagens do popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'refreshAllTabs') {
    refreshAllMercadoLivreTabs().then(count => {
      sendResponse({ success: true, count: count });
    }).catch(error => {
      sendResponse({ success: false, error: error.message });
    });
    return true; // Indica que a resposta será assíncrona
  }

  if (request.action === 'getTabCount') {
    // Esta ação não é mais usada diretamente pelo popup, mas mantida por segurança
    countMercadoLivreTabs().then(count => {
      sendResponse({ count: count });
    });
    return true;
  }
});

// Função para contar abas do Mercado Livre com título "Detalhe" ou "Mensagens"
async function countMercadoLivreTabs() {
  try {
    const tabs = await chrome.tabs.query({});

    const mlRelevantTabs = tabs.filter(tab => {
      const isMercadoLivre = tab.url && (
        tab.url.includes('mercadolivre.com.br') ||
        tab.url.includes('mercadolibre.com')
      );
      // Verifica se o título inclui "Detalhe" OU "Mensagens"
      const hasRelevantTitle = tab.title && (tab.title.includes('Detalhe') || tab.title.includes('Mensagens'));

      return isMercadoLivre && hasRelevantTitle;
    });

    return mlRelevantTabs.length;
  } catch (error) {
    console.error('Erro ao contar abas:', error);
    return 0;
  }
}

// Função para atualizar o badge do ícone
async function updateBadge() {
  const count = await countMercadoLivreTabs();

  // Atualiza o texto do badge
  chrome.action.setBadgeText({
    text: count > 0 ? count.toString() : ''
  });

  // Define a cor do badge (vermelho vibrante para destaque)
  chrome.action.setBadgeBackgroundColor({
    color: '#FF4444'
  });

  // Atualiza o título do hover
  chrome.action.setTitle({
    title: count > 0
      ? `${count} aba${count > 1 ? 's' : ''} do ML com "Detalhe" ou "Mensagens"`
      : 'Nenhuma aba do ML com "Detalhe" ou "Mensagens"'
  });
}

// Eventos para monitorar mudanças nas abas e atualizar o badge
chrome.tabs.onCreated.addListener(updateBadge); // Nova aba aberta
chrome.tabs.onRemoved.addListener(updateBadge);  // Aba fechada
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // Atualiza quando o título ou URL mudar
  if (changeInfo.title || changeInfo.url) {
    updateBadge();
  }
});
chrome.tabs.onActivated.addListener(updateBadge); // Aba ativada/focada

// Atualiza imediatamente quando a extensão é carregada ou instalada
chrome.runtime.onStartup.addListener(updateBadge);
chrome.runtime.onInstalled.addListener(async () => {
  console.log('Extensão instalada/atualizada');
  await setDynamicIcon(); // Garante que o ícone seja definido na instalação
  await updateBadge();
});

// Atualiza a cada 5 segundos para garantir sincronização (além dos listeners de eventos)
setInterval(updateBadge, 5000);

// Cria os ícones e atualiza badge quando o service worker é ativado
(async () => {
  console.log('Service worker ativado');
  await setDynamicIcon();
  await updateBadge();
})();