// Função para mostrar mensagem de status
function showStatusMessage(message, isSuccess = true) {
  const statusElement = document.getElementById('statusMessage');
  if (statusElement) {
    statusElement.textContent = message;
    statusElement.className = `status-message ${isSuccess ? 'status-success' : 'status-error'}`;
    statusElement.style.display = 'block';

    // Remove a mensagem após 3 segundos
    setTimeout(() => {
      statusElement.style.display = 'none';
    }, 3000);
  }
}

// Função para atualizar todas as abas do ML com "Detalhe" ou "Mensagens"
async function refreshAllTabs() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'refreshAllTabs' });

    if (response.success) {
      if (response.count > 0) {
        showStatusMessage(`${response.count}  aba${response.count > 1 ? 's' : ''} atualizada${response.count > 1 ? 's' : ''}!`, true);
      } else {
        showStatusMessage('Nenhuma aba encontrada para atualizar', false);
      }
      // Atualiza a contagem após o refresh
      setTimeout(updateCountDisplay, 1000); // Garante que a contagem no popup seja atualizada
    } else {
      showStatusMessage('Erro ao atualizar abas: ' + response.error, false);
    }
  } catch (error) {
    showStatusMessage('Erro de comunicação: ' + error.message, false);
  }
}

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

// Função para atualizar a contagem no popup
async function updateCountDisplay() {
  const count = await countMercadoLivreTabs();
  const tabCountElement = document.getElementById('tabCount');

  if (tabCountElement) {
    tabCountElement.textContent = count + ' abas'; // Adiciona o espaço e "abas" aqui
  }
}

// Atualiza a contagem quando o popup é aberto
document.addEventListener('DOMContentLoaded', async () => {
  await updateCountDisplay(); // Mostra a contagem inicial

  // Adiciona evento ao botão de refresh da contagem no popup
  const refreshBtn = document.getElementById('refreshBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      await updateCountDisplay();

      // Feedback visual
      refreshBtn.textContent = 'Atualizado!';
      setTimeout(() => {
        refreshBtn.textContent = 'Atualizar Contagem';
      }, 1000);
    });
  }

  // Adiciona evento ao botão de refresh de todas as abas
  const refreshAllBtn = document.getElementById('refreshAllBtn');
  if (refreshAllBtn) {
    refreshAllBtn.addEventListener('click', async () => {
      // Feedback visual
      const originalText = refreshAllBtn.innerHTML;
      refreshAllBtn.innerHTML = '⏳ Atualizando...';
      refreshAllBtn.disabled = true;

      await refreshAllTabs();

      // Restaura o botão
      setTimeout(() => {
        refreshAllBtn.innerHTML = originalText;
        refreshAllBtn.disabled = false;
      }, 2000);
    });
  }
});

// Atualiza a contagem a cada 2 segundos enquanto o popup estiver aberto (garantia)
setInterval(updateCountDisplay, 2000);