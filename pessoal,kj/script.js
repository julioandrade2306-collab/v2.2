// ===== CONFIGURAÇÃO DO JOGO =====
const GameConfig = {
    MAX_POINTS: 180,
    MIN_STORY_LENGTH: 50,
    MAX_STORY_LENGTH: 500,
    MAX_NAME_LENGTH: 30,
    BATTLE_MAX_ROUNDS: 10,
    HEALTH_BASE: 100,
    CARD_TYPES: {
        warrior: { 
            icon: '⚔️', 
            color: '#ef4444',
            advantage: ['beast'],
            bonus: { defense: 1.1 }
        },
        mage: { 
            icon: '🔮', 
            color: '#8b5cf6',
            advantage: ['warrior'],
            bonus: { attack: 1.1 }
        },
        rogue: { 
            icon: '🗡️', 
            color: '#10b981',
            advantage: ['mage'],
            bonus: { speed: 1.15 }
        },
        beast: { 
            icon: '🐉', 
            color: '#f59e0b',
            advantage: ['rogue'],
            bonus: { doubleAttack: true }
        },
        mystic: { 
            icon: '✨', 
            color: '#ec4899',
            advantage: ['warrior', 'mage'],
            bonus: { healPerRound: 0.05 }
        }
    },
    RARITY_THRESHOLDS: {
        common: 150,
        rare: 200,
        epic: 250,
        legendary: 280
    }
};

// ===== ESTADO DO JOGO =====
let gameState = {
    cards: JSON.parse(localStorage.getItem('mythicCards')) || [],
    battleStats: JSON.parse(localStorage.getItem('battleStats')) || { 
        wins: 0, 
        losses: 0,
        history: []
    },
    settings: JSON.parse(localStorage.getItem('gameSettings')) || {
        volume: 0.5,
        animations: true,
        theme: 'blue'
    }
};

// ===== INICIALIZAÇÃO =====
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    createParticles();
});

function initializeApp() {
    initializeNavigation();
    initializeCardCreation();
    initializeBattle();
    initializeTrade();
    initializeRules();
    updateCollection();
    updateBattleSelectors();
    updateTradeSelectors();
    updateStatsDisplay();
    loadMarketplace();
    
    // Carregar cartas de exemplo se estiver vazio
    if (gameState.cards.length === 0) {
        loadSampleCards();
    }
}

// ===== SISTEMA DE NAVEGAÇÃO =====
function initializeNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mainNav = document.getElementById('mainNav');
    
    // Navegação por tabs
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;
            
            // Atualizar estados ativos
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Mostrar conteúdo alvo
            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === targetTab) {
                    content.classList.add('active');
                    document.body.scrollTop = 0;
                    document.documentElement.scrollTop = 0;
                }
            });
            
            // Fechar menu mobile
            mainNav.classList.remove('active');
            
            // Atualizar dados específicos
            switch(targetTab) {
                case 'collection':
                    updateCollection();
                    break;
                case 'battle':
                    updateBattleSelectors();
                    break;
                case 'trade':
                    updateTradeSelectors();
                    loadMarketplace();
                    break;
            }
            
            showNotification(`Acessando: ${btn.querySelector('span').textContent}`, 'info');
        });
    });
    
    // Menu mobile
    mobileMenuBtn.addEventListener('click', () => {
        mainNav.classList.toggle('active');
    });
    
    // Fechar menu ao clicar fora
    document.addEventListener('click', (e) => {
        if (!mainNav.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
            mainNav.classList.remove('active');
        }
    });
}

// ===== SISTEMA DE CRIAÇÃO DE CARTAS =====
function initializeCardCreation() {
    // Elementos DOM
    const cardName = document.getElementById('cardName');
    const cardStory = document.getElementById('cardStory');
    const cardTypeInput = document.getElementById('cardType');
    const typeOptions = document.querySelectorAll('.type-option');
    const nextStepBtn = document.getElementById('nextStep');
    const prevStepBtn = document.getElementById('prevStep');
    const generateBtn = document.getElementById('generateCard');
    const randomizeBtn = document.getElementById('randomizeStats');
    
    // Contadores de caracteres
    cardName.addEventListener('input', updateCharCounts);
    cardStory.addEventListener('input', updateCharCounts);
    
    // Seletor de tipo
    typeOptions.forEach(option => {
        option.addEventListener('click', () => {
            typeOptions.forEach(opt => opt.classList.remove('active'));
            option.classList.add('active');
            cardTypeInput.value = option.dataset.type;
            updateCardPreview();
        });
    });
    
    // Sistema de steps
    nextStepBtn.addEventListener('click', () => {
        if (validateStep1()) {
            switchStep(2);
            updateCardPreview();
        }
    });
    
    prevStepBtn.addEventListener('click', () => switchStep(1));
    
    // Sliders de atributos
    const attackSlider = document.getElementById('cardAttack');
    const defenseSlider = document.getElementById('cardDefense');
    const speedSlider = document.getElementById('cardSpeed');
    
    [attackSlider, defenseSlider, speedSlider].forEach(slider => {
        slider.addEventListener('input', () => {
            updateStatDisplays();
            updatePointsSummary();
            updateCardPreview();
        });
    });
    
    // Gerar carta
    generateBtn.addEventListener('click', generateCard);
    
    // Randomizar stats
    randomizeBtn.addEventListener('click', randomizeStats);
    
    // Inicializar
    updateCharCounts();
    updateStatDisplays();
    updatePointsSummary();
}

function updateCharCounts() {
    const nameCount = document.getElementById('nameCount');
    const storyCount = document.getElementById('storyCount');
    
    nameCount.textContent = `${document.getElementById('cardName').value.length}/${GameConfig.MAX_NAME_LENGTH}`;
    storyCount.textContent = `${document.getElementById('cardStory').value.length}/${GameConfig.MAX_STORY_LENGTH}`;
}

function validateStep1() {
    const name = document.getElementById('cardName').value.trim();
    const story = document.getElementById('cardStory').value.trim();
    
    if (!name) {
        showNotification('Por favor, insira o nome do herói!', 'error');
        return false;
    }
    
    if (!story) {
        showNotification('Por favor, conte a história do herói!', 'error');
        return false;
    }
    
    if (story.length < GameConfig.MIN_STORY_LENGTH) {
        showNotification(`A história precisa ter pelo menos ${GameConfig.MIN_STORY_LENGTH} caracteres!`, 'error');
        return false;
    }
    
    return true;
}

function switchStep(stepNumber) {
    const steps = document.querySelectorAll('.form-step');
    steps.forEach(step => step.classList.remove('active'));
    document.getElementById(`step${stepNumber}`).classList.add('active');
    
    // Scroll para topo do form
    document.querySelector('.form-section').scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
    });
}

function updateStatDisplays() {
    const attackValue = document.getElementById('attackValue');
    const defenseValue = document.getElementById('defenseValue');
    const speedValue = document.getElementById('speedValue');
    
    attackValue.textContent = document.getElementById('cardAttack').value;
    defenseValue.textContent = document.getElementById('cardDefense').value;
    speedValue.textContent = document.getElementById('cardSpeed').value;
}

function updatePointsSummary() {
    const attack = parseInt(document.getElementById('cardAttack').value);
    const defense = parseInt(document.getElementById('cardDefense').value);
    const speed = parseInt(document.getElementById('cardSpeed').value);
    
    const total = attack + defense + speed;
    const remaining = GameConfig.MAX_POINTS - total;
    
    const remainingEl = document.getElementById('remainingPoints');
    const warningEl = document.getElementById('pointsWarning');
    
    remainingEl.textContent = remaining;
    
    if (remaining === 0) {
        remainingEl.style.color = '#00ff00';
        warningEl.style.display = 'none';
    } else if (remaining > 0) {
        remainingEl.style.color = '#ffaa00';
        warningEl.style.display = 'flex';
    } else {
        remainingEl.style.color = '#ff4444';
        warningEl.style.display = 'flex';
        warningEl.querySelector('span').textContent = `Você excedeu ${Math.abs(remaining)} pontos!`;
    }
}

function randomizeStats() {
    // Distribuir pontos aleatoriamente
    let points = GameConfig.MAX_POINTS;
    const min = 20; // Mínimo por stat
    
    const attack = Math.max(min, Math.floor(Math.random() * (points - min * 2)));
    points -= attack;
    
    const defense = Math.max(min, Math.floor(Math.random() * (points - min)));
    points -= defense;
    
    const speed = points;
    
    document.getElementById('cardAttack').value = attack;
    document.getElementById('cardDefense').value = defense;
    document.getElementById('cardSpeed').value = speed;
    
    updateStatDisplays();
    updatePointsSummary();
    updateCardPreview();
    
    showNotification('Atributos randomizados!', 'success');
}

function updateCardPreview() {
    const container = document.getElementById('cardPreviewContainer');
    const name = document.getElementById('cardName').value.trim();
    const story = document.getElementById('cardStory').value.trim();
    const type = document.getElementById('cardType').value;
    
    if (!name || !story) {
        container.innerHTML = `
            <div class="empty-preview">
                <i class="fas fa-gem"></i>
                <p>Sua carta aparecerá aqui</p>
                <p class="small-text">Complete o formulário ao lado</p>
            </div>
        `;
        return;
    }
    
    const attack = parseInt(document.getElementById('cardAttack').value);
    const defense = parseInt(document.getElementById('cardDefense').value);
    const speed = parseInt(document.getElementById('cardSpeed').value);
    const power = Math.floor((attack + defense + speed) / 3);
    
    const card = {
        id: 'preview',
        name: name || 'Nome do Herói',
        story: story || 'História será exibida aqui...',
        attack,
        defense,
        speed,
        type,
        power,
        rarity: calculateRarity(attack + defense + speed),
        createdAt: new Date().toISOString()
    };
    
    container.innerHTML = createCardHTML(card);
}

function calculateRarity(totalPoints) {
    if (totalPoints >= GameConfig.RARITY_THRESHOLDS.legendary) return 'legendary';
    if (totalPoints >= GameConfig.RARITY_THRESHOLDS.epic) return 'epic';
    if (totalPoints >= GameConfig.RARITY_THRESHOLDS.rare) return 'rare';
    return 'common';
}

function generateCard() {
    const name = document.getElementById('cardName').value.trim();
    const story = document.getElementById('cardStory').value.trim();
    const type = document.getElementById('cardType').value;
    const attack = parseInt(document.getElementById('cardAttack').value);
    const defense = parseInt(document.getElementById('cardDefense').value);
    const speed = parseInt(document.getElementById('cardSpeed').value);
    
    // Validação final
    if (!validateStep1()) return;
    
    const totalPoints = attack + defense + speed;
    if (totalPoints !== GameConfig.MAX_POINTS) {
        showNotification(`Você deve usar exatamente ${GameConfig.MAX_POINTS} pontos!`, 'error');
        return;
    }
    
    // Criar objeto da carta
    const newCard = {
        id: Date.now(),
        name,
        story,
        attack,
        defense,
        speed,
        type,
        power: Math.floor((attack + defense + speed) / 3),
        rarity: calculateRarity(totalPoints),
        createdAt: new Date().toISOString(),
        battles: { wins: 0, losses: 0 },
        isTraded: false
    };
    
    // Adicionar à coleção
    gameState.cards.push(newCard);
    saveGameState();
    
    // Mostrar confirmação
    showCardCreationSuccess(newCard);
    
    // Resetar formulário
    resetCardForm();
    
    // Atualizar displays
    updateCollection();
    updateBattleSelectors();
    updateTradeSelectors();
    updateStatsDisplay();
}

function showCardCreationSuccess(card) {
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    const modalAction = document.getElementById('modalAction');
    const modal = document.getElementById('resultModal');
    
    modalTitle.textContent = '🎉 Carta Criada com Sucesso!';
    modalBody.innerHTML = `
        <div style="text-align: center;">
            <div style="font-size: 4rem; margin-bottom: 1rem;">
                ${GameConfig.CARD_TYPES[card.type].icon}
            </div>
            <h3 style="color: var(--gold); margin-bottom: 1rem;">${card.name}</h3>
            <p style="color: var(--cyan); margin-bottom: 1.5rem;">${card.rarity.toUpperCase()} • ${card.type.toUpperCase()}</p>
            
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-bottom: 1.5rem;">
                <div style="text-align: center;">
                    <div style="font-size: 1.2rem; font-weight: bold; color: var(--gold);">${card.attack}</div>
                    <div style="font-size: 0.8rem; color: var(--cyan);">ATQ</div>
                </div>
                <div style="text-align: center;">
                    <div style="font-size: 1.2rem; font-weight: bold; color: var(--gold);">${card.defense}</div>
                    <div style="font-size: 0.8rem; color: var(--cyan);">DEF</div>
                </div>
                <div style="text-align: center;">
                    <div style="font-size: 1.2rem; font-weight: bold; color: var(--gold);">${card.speed}</div>
                    <div style="font-size: 0.8rem; color: var(--cyan);">VEL</div>
                </div>
            </div>
            
            <p style="font-style: italic; color: var(--light-gray);">
                "${card.story.substring(0, 100)}..."
            </p>
        </div>
    `;
    
    modalAction.textContent = 'Continuar';
    modalAction.onclick = () => {
        modal.classList.remove('active');
        showNotification(`"${card.name}" foi adicionado à sua coleção!`, 'success');
    };
    
    modal.classList.add('active');
}

function resetCardForm() {
    document.getElementById('cardName').value = '';
    document.getElementById('cardStory').value = '';
    document.getElementById('cardAttack').value = 60;
    document.getElementById('cardDefense').value = 60;
    document.getElementById('cardSpeed').value = 60;
    
    document.querySelectorAll('.type-option').forEach(opt => opt.classList.remove('active'));
    document.querySelector('.type-option[data-type="warrior"]').classList.add('active');
    document.getElementById('cardType').value = 'warrior';
    
    switchStep(1);
    updateCharCounts();
    updateStatDisplays();
    updatePointsSummary();
    updateCardPreview();
}

// ===== TEMPLATE DA CARTA =====
function createCardHTML(card, includeActions = true) {
    const typeInfo = GameConfig.CARD_TYPES[card.type];
    const rarityClass = card.rarity || 'common';
    
    return `
        <div class="card" data-card-id="${card.id}" data-type="${card.type}" data-rarity="${rarityClass}">
            <div class="card-header">
                <span class="card-name">${card.name}</span>
                <span class="card-type">${typeInfo.icon}</span>
            </div>
            
            ${card.rarity ? `
                <div class="card-rarity ${rarityClass}">
                    ${rarityClass.toUpperCase()}
                </div>
            ` : ''}
            
            <div class="card-story" style="border-left-color: ${typeInfo.color}">
                ${card.story}
            </div>
            
            <div class="card-stats">
                <div class="stat">
                    <span class="stat-label">⚔️ ATQ</span>
                    <span class="stat-value">${card.attack}</span>
                </div>
                <div class="stat">
                    <span class="stat-label">🛡️ DEF</span>
                    <span class="stat-value">${card.defense}</span>
                </div>
                <div class="stat">
                    <span class="stat-label">⚡ VEL</span>
                    <span class="stat-value">${card.speed}</span>
                </div>
            </div>
            
            <div class="card-power">
                <div class="power-label">PODER TOTAL</div>
                <div class="power-value">${card.attack + card.defense + card.speed}</div>
            </div>
            
            ${includeActions ? `
                <div class="card-actions">
                    <button class="card-btn delete" onclick="deleteCard(${card.id})">
                        <i class="fas fa-trash"></i> Excluir
                    </button>
                    <button class="card-btn battle" onclick="selectCardForBattle(${card.id})">
                        <i class="fas fa-fist-raised"></i> Batalhar
                    </button>
                </div>
            ` : ''}
        </div>
    `;
}

// ===== SISTEMA DE BATALHA =====
function initializeBattle() {
    // Elementos DOM
    const playerSelect = document.getElementById('playerCardSelect');
    const opponentSelect = document.getElementById('opponentCardSelect');
    const startBattleBtn = document.getElementById('startBattle');
    const simulateBattleBtn = document.getElementById('simulateBattle');
    const quickBattleBtn = document.getElementById('quickBattle');
    const aiBattleBtn = document.getElementById('aiBattle');
    const tournamentBtn = document.getElementById('tournamentMode');
    const clearLogBtn = document.getElementById('clearLog');
    
    // Listeners
    playerSelect.addEventListener('change', (e) => {
        updateBattleCard(e.target.value, 'player');
        checkBattleReady();
    });
    
    opponentSelect.addEventListener('change', (e) => {
        updateBattleCard(e.target.value, 'opponent');
        checkBattleReady();
    });
    
    startBattleBtn.addEventListener('click', startBattle);
    simulateBattleBtn.addEventListener('click', () => startBattle(true));
    quickBattleBtn.addEventListener('click', quickBattle);
    aiBattleBtn.addEventListener('click', aiBattle);
    tournamentBtn.addEventListener('click', tournamentMode);
    clearLogBtn.addEventListener('click', clearBattleLog);
    
    // Inicializar log
    clearBattleLog();
    addLogEntry('Sistema', 'Aguardando início da batalha...', 'system');
}

function updateBattleSelectors() {
    const playerSelect = document.getElementById('playerCardSelect');
    const opponentSelect = document.getElementById('opponentCardSelect');
    
    const options = gameState.cards.map(card => 
        `<option value="${card.id}">${card.name} (⚔️${card.attack} 🛡️${card.defense} ⚡${card.speed})</option>`
    ).join('');
    
    playerSelect.innerHTML = '<option value="">Escolha sua carta...</option>' + options;
    opponentSelect.innerHTML = '<option value="">Escolha oponente...</option>' + options;
}

function updateBattleCard(cardId, side) {
    const card = gameState.cards.find(c => c.id === parseInt(cardId));
    const container = document.getElementById(`${side}Card`);
    const infoEl = document.getElementById(`${side}CardInfo`);
    
    if (card) {
        container.innerHTML = createCardHTML(card, false);
        infoEl.textContent = `${card.name} | Poder: ${card.attack + card.defense + card.speed}`;
        
        // Atualizar habilidades
        updateAbilities(card, side);
    } else {
        container.innerHTML = `
            <div class="empty-card-slot">
                <i class="fas fa-${side === 'player' ? 'hand-pointer' : 'shield-alt'}"></i>
                <p>Selecione uma carta ${side === 'player' ? 'da sua coleção' : 'oponente'}</p>
            </div>
        `;
        infoEl.textContent = 'Nenhuma carta selecionada';
    }
}

function updateAbilities(card, side) {
    const container = document.getElementById(`${side}Abilities`);
    const typeInfo = GameConfig.CARD_TYPES[card.type];
    
    let abilities = [];
    
    if (typeInfo.bonus.attack) {
        abilities.push(`+${Math.round((typeInfo.bonus.attack - 1) * 100)}% ATQ`);
    }
    if (typeInfo.bonus.defense) {
        abilities.push(`+${Math.round((typeInfo.bonus.defense - 1) * 100)}% DEF`);
    }
    if (typeInfo.bonus.speed) {
        abilities.push(`+${Math.round((typeInfo.bonus.speed - 1) * 100)}% VEL`);
    }
    if (typeInfo.bonus.doubleAttack) {
        abilities.push('ATAQUE DUPLO');
    }
    if (typeInfo.bonus.healPerRound) {
        abilities.push(`CURA ${typeInfo.bonus.healPerRound * 100}% POR RODADA`);
    }
    
    container.innerHTML = `
        <div class="abilities-display">
            <strong>Habilidades:</strong>
            <div>${abilities.join(' • ')}</div>
        </div>
    `;
}

function checkBattleReady() {
    const playerValue = document.getElementById('playerCardSelect').value;
    const opponentValue = document.getElementById('opponentCardSelect').value;
    const startBtn = document.getElementById('startBattle');
    const simulateBtn = document.getElementById('simulateBattle');
    
    const isReady = playerValue && opponentValue && playerValue !== opponentValue;
    
    startBtn.disabled = !isReady;
    simulateBtn.disabled = !isReady;
}

function startBattle(isSimulation = false) {
    const playerCardId = parseInt(document.getElementById('playerCardSelect').value);
    const opponentCardId = parseInt(document.getElementById('opponentCardSelect').value);
    
    const playerCard = gameState.cards.find(c => c.id === playerCardId);
    const opponentCard = gameState.cards.find(c => c.id === opponentCardId);
    
    if (!playerCard || !opponentCard) return;
    
    // Preparar batalha
    clearBattleLog();
    addLogEntry('Sistema', `Batalha iniciada: ${playerCard.name} vs ${opponentCard.name}`, 'system');
    
    // Desabilitar controles
    const startBtn = document.getElementById('startBattle');
    const simulateBtn = document.getElementById('simulateBattle');
    startBtn.disabled = true;
    simulateBtn.disabled = true;
    
    // Iniciar simulação
    simulateBattle(playerCard, opponentCard, isSimulation);
}

function simulateBattle(playerCard, opponentCard, isSimulation) {
    let playerHP = GameConfig.HEALTH_BASE + playerCard.defense;
    let opponentHP = GameConfig.HEALTH_BASE + opponentCard.defense;
    let round = 1;
    
    const typeInfoPlayer = GameConfig.CARD_TYPES[playerCard.type];
    const typeInfoOpponent = GameConfig.CARD_TYPES[opponentCard.type];
    
    const battleInterval = setInterval(() => {
        if (round > GameConfig.BATTLE_MAX_ROUNDS) {
            endBattle(playerCard, opponentCard, playerHP > opponentHP ? 'player' : 'opponent');
            clearInterval(battleInterval);
            return;
        }
        
        updateRoundDisplay(round);
        addLogEntry('Sistema', `--- Rodada ${round} ---`, 'system');
        
        // Determinar quem ataca primeiro
        let playerFirst = true;
        let playerSpeed = playerCard.speed;
        let opponentSpeed = opponentCard.speed;
        
        // Aplicar bônus de tipo
        if (typeInfoPlayer.bonus.speed) playerSpeed *= typeInfoPlayer.bonus.speed;
        if (typeInfoOpponent.bonus.speed) opponentSpeed *= typeInfoOpponent.bonus.speed;
        
        if (opponentSpeed > playerSpeed) {
            playerFirst = false;
        } else if (playerSpeed === opponentSpeed) {
            playerFirst = Math.random() > 0.5;
        }
        
        // Executar rodada
        if (playerFirst) {
            executeAttack(playerCard, opponentCard, typeInfoPlayer, 'player', 'opponent');
            if (opponentHP <= 0) {
                endBattle(playerCard, opponentCard, 'player');
                clearInterval(battleInterval);
                return;
            }
            
            executeAttack(opponentCard, playerCard, typeInfoOpponent, 'opponent', 'player');
            if (playerHP <= 0) {
                endBattle(playerCard, opponentCard, 'opponent');
                clearInterval(battleInterval);
                return;
            }
        } else {
            executeAttack(opponentCard, playerCard, typeInfoOpponent, 'opponent', 'player');
            if (playerHP <= 0) {
                endBattle(playerCard, opponentCard, 'opponent');
                clearInterval(battleInterval);
                return;
            }
            
            executeAttack(playerCard, opponentCard, typeInfoPlayer, 'player', 'opponent');
            if (opponentHP <= 0) {
                endBattle(playerCard, opponentCard, 'player');
                clearInterval(battleInterval);
                return;
            }
        }
        
        // Aplicar cura por rodada (místicos)
        if (typeInfoPlayer.bonus.healPerRound) {
            const heal = Math.floor(playerHP * typeInfoPlayer.bonus.healPerRound);
            playerHP += heal;
            addLogEntry(playerCard.name, `Cura ${heal} HP (bônus místico)`, 'player');
            updateHealthBar('player', playerHP);
        }
        
        if (typeInfoOpponent.bonus.healPerRound) {
            const heal = Math.floor(opponentHP * typeInfoOpponent.bonus.healPerRound);
            opponentHP += heal;
            addLogEntry(opponentCard.name, `Cura ${heal} HP (bônus místico)`, 'opponent');
            updateHealthBar('opponent', opponentHP);
        }
        
        round++;
        
        // Modo simulação: acelerar
        if (isSimulation && round <= 3) {
            clearInterval(battleInterval);
            for (let i = round; i <= GameConfig.BATTLE_MAX_ROUNDS; i++) {
                // Simulação rápida dos rounds restantes
                // (implementação simplificada)
            }
            const winner = playerHP > opponentHP ? 'player' : 'opponent';
            endBattle(playerCard, opponentCard, winner);
        }
    }, isSimulation ? 500 : 1500);
}

function executeAttack(attacker, defender, attackerType, attackerSide, defenderSide) {
    let damage = Math.floor(attacker.attack * (0.7 + Math.random() * 0.6));
    
    // Aplicar bônus de tipo
    if (attackerType.bonus.attack) damage *= attackerType.bonus.attack;
    
    // Ataque duplo (feras)
    if (attackerType.bonus.doubleAttack && Math.random() > 0.5) {
        damage *= 2;
        addLogEntry(attacker.name, `ATAQUE DUPLO!`, attackerSide);
    }
    
    // Verificar vantagem de tipo
    if (attackerType.advantage.includes(defender.type)) {
        damage *= 1.2;
        addLogEntry(attacker.name, `Vantagem de tipo! (+20% dano)`, attackerSide);
    }
    
    // Aplicar defesa
    let defense = defender.defense;
    const defenderType = GameConfig.CARD_TYPES[defender.type];
    if (defenderType.bonus.defense) defense *= defenderType.bonus.defense;
    
    damage = Math.max(1, Math.floor(damage * (100 / (100 + defense))));
    
    // Aplicar dano
    if (defenderSide === 'player') {
        const playerHP = updateHealthBar('player', -damage);
        addLogEntry(attacker.name, `Causa ${damage} de dano!`, attackerSide);
        return playerHP;
    } else {
        const opponentHP = updateHealthBar('opponent', -damage);
        addLogEntry(attacker.name, `Causa ${damage} de dano!`, attackerSide);
        return opponentHP;
    }
}

function updateHealthBar(side, change) {
    const healthBar = document.getElementById(`${side}HealthBar`);
    const healthFill = healthBar.querySelector('.health-fill');
    const healthText = document.getElementById(`${side}HealthText`);
    
    let currentHP = parseInt(healthFill.style.width) || 100;
    
    if (typeof change === 'number') {
        currentHP = Math.max(0, Math.min(100, currentHP + change));
    } else {
        currentHP = Math.max(0, Math.min(100, change));
    }
    
    healthFill.style.width = `${currentHP}%`;
    healthText.textContent = `${currentHP}%`;
    
    // Mudar cor baseado na saúde
    if (currentHP > 50) {
        healthFill.style.background = 'linear-gradient(90deg, var(--success), #00e676)';
    } else if (currentHP > 20) {
        healthFill.style.background = 'linear-gradient(90deg, var(--warning), #ffca28)';
    } else {
        healthFill.style.background = 'linear-gradient(90deg, var(--error), #ff5252)';
    }
    
    return currentHP;
}

function updateRoundDisplay(round) {
    document.getElementById('currentRound').textContent = round;
    
    const dots = document.querySelectorAll('.round-dot');
    dots.forEach((dot, index) => {
        if (index < round) {
            dot.classList.add('active');
        } else {
            dot.classList.remove('active');
        }
    });
}

function addLogEntry(source, message, type = 'system') {
    const logContent = document.getElementById('logContent');
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const logEntry = document.createElement('div');
    logEntry.className = `log-entry ${type}`;
    logEntry.innerHTML = `
        <span class="log-time">[${time}]</span>
        <span class="log-text"><strong>${source}:</strong> ${message}</span>
    `;
    
    logContent.appendChild(logEntry);
    logContent.scrollTop = logContent.scrollHeight;
}

function clearBattleLog() {
    const logContent = document.getElementById('logContent');
    logContent.innerHTML = `
        <div class="log-entry system">
            <span class="log-time">[00:00]</span>
            <span class="log-text">Aguardando início da batalha...</span>
        </div>
    `;
}

function endBattle(playerCard, opponentCard, winner) {
    const resultDiv = document.getElementById('battleResult');
    const isPlayerWin = winner === 'player';
    
    // Atualizar estatísticas
    if (isPlayerWin) {
        gameState.battleStats.wins++;
        playerCard.battles.wins = (playerCard.battles.wins || 0) + 1;
        opponentCard.battles.losses = (opponentCard.battles.losses || 0) + 1;
    } else {
        gameState.battleStats.losses++;
        playerCard.battles.losses = (playerCard.battles.losses || 0) + 1;
        opponentCard.battles.wins = (opponentCard.battles.wins || 0) + 1;
    }
    
    // Adicionar ao histórico
    gameState.battleStats.history.unshift({
        date: new Date().toISOString(),
        player: playerCard.name,
        opponent: opponentCard.name,
        winner: isPlayerWin ? playerCard.name : opponentCard.name,
        playerScore: gameState.battleStats.wins,
        opponentScore: gameState.battleStats.losses
    });
    
    // Manter apenas últimos 10
    gameState.battleStats.history = gameState.battleStats.history.slice(0, 10);
    
    // Salvar estado
    saveGameState();
    
    // Mostrar resultado
    if (isPlayerWin) {
        resultDiv.innerHTML = `
            <h3>🏆 VITÓRIA ÉPICA! 🏆</h3>
            <p style="font-size: 1.2rem; margin-top: 1rem;">${playerCard.name} derrotou ${opponentCard.name}!</p>
            <div style="margin-top: 1rem; color: var(--cyan);">
                <p>Vitórias totais: ${gameState.battleStats.wins}</p>
                <p>${playerCard.name}: ${playerCard.battles.wins || 0}W - ${playerCard.battles.losses || 0}L</p>
            </div>
        `;
        addLogEntry('Sistema', `🏆 ${playerCard.name} VENCEU A BATALHA!`, 'player');
    } else {
        resultDiv.innerHTML = `
            <h3 style="color: var(--error);">💀 DERROTA 💀</h3>
            <p style="font-size: 1.2rem; margin-top: 1rem;">${opponentCard.name} derrotou ${playerCard.name}!</p>
            <div style="margin-top: 1rem; color: var(--cyan);">
                <p>Derrotas totais: ${gameState.battleStats.losses}</p>
                <p>${playerCard.name}: ${playerCard.battles.wins || 0}W - ${playerCard.battles.losses || 0}L</p>
            </div>
        `;
        addLogEntry('Sistema', `💀 ${opponentCard.name} VENCEU A BATALHA!`, 'opponent');
    }
    
    resultDiv.classList.remove('hidden');
    
    // Atualizar displays
    updateStatsDisplay();
    updateBattleHistory();
    
    // Reabilitar controles
    setTimeout(() => {
        document.getElementById('startBattle').disabled = false;
        document.getElementById('simulateBattle').disabled = false;
    }, 2000);
    
    // Scroll para resultado
    setTimeout(() => {
        resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 500);
}

function quickBattle() {
    if (gameState.cards.length < 2) {
        showNotification('Precisa de pelo menos 2 cartas para batalha rápida!', 'error');
        return;
    }
    
    // Selecionar duas cartas aleatórias diferentes
    const randomIndex1 = Math.floor(Math.random() * gameState.cards.length);
    let randomIndex2;
    do {
        randomIndex2 = Math.floor(Math.random() * gameState.cards.length);
    } while (randomIndex2 === randomIndex1);
    
    const playerCard = gameState.cards[randomIndex1];
    const opponentCard = gameState.cards[randomIndex2];
    
    // Preencher seletores
    document.getElementById('playerCardSelect').value = playerCard.id;
    document.getElementById('opponentCardSelect').value = opponentCard.id;
    
    updateBattleCard(playerCard.id, 'player');
    updateBattleCard(opponentCard.id, 'opponent');
    checkBattleReady();
    
    showNotification(`Batalha rápida: ${playerCard.name} vs ${opponentCard.name}`, 'info');
}

function aiBattle() {
    if (gameState.cards.length < 1) {
        showNotification('Precisa de pelo menos 1 carta para batalhar contra a IA!', 'error');
        return;
    }
    
    // Selecionar uma carta aleatória do jogador
    const playerCard = gameState.cards[Math.floor(Math.random() * gameState.cards.length)];
    
    // Criar carta da IA
    const aiCard = generateAICard(playerCard);
    
    // Adicionar temporariamente à coleção
    const tempCard = { ...aiCard, id: 'ai_' + Date.now() };
    gameState.cards.push(tempCard);
    
    // Preencher seletores
    document.getElementById('playerCardSelect').value = playerCard.id;
    document.getElementById('opponentCardSelect').value = tempCard.id;
    
    updateBattleCard(playerCard.id, 'player');
    updateBattleCard(tempCard.id, 'opponent');
    checkBattleReady();
    
    showNotification(`Desafio da IA: ${playerCard.name} vs ${aiCard.name}`, 'info');
    
    // Remover carta da IA após batalha
    setTimeout(() => {
        gameState.cards = gameState.cards.filter(c => c.id !== tempCard.id);
        updateBattleSelectors();
    }, 100);
}

function generateAICard(playerCard) {
    const types = Object.keys(GameConfig.CARD_TYPES);
    const aiType = types[Math.floor(Math.random() * types.length)];
    
    // Criar carta balanceada contra a do jogador
    const totalPoints = GameConfig.MAX_POINTS;
    const attack = Math.floor(Math.random() * 70) + 30;
    const defense = Math.floor(Math.random() * 70) + 30;
    const speed = totalPoints - attack - defense;
    
    const name = `Guardião ${aiType.charAt(0).toUpperCase() + aiType.slice(1)}`;
    const story = `Um poderoso ${aiType} criado pela IA para desafiar os heróis.`;
    
    return {
        id: Date.now(),
        name,
        story,
        attack,
        defense,
        speed,
        type: aiType,
        power: Math.floor((attack + defense + speed) / 3),
        rarity: calculateRarity(totalPoints),
        isAI: true
    };
}

function tournamentMode() {
    if (gameState.cards.length < 4) {
        showNotification('Precisa de pelo menos 4 cartas para um torneio!', 'error');
        return;
    }
    
    showNotification('Modo torneio em desenvolvimento!', 'info');
}

function updateBattleHistory() {
    const container = document.getElementById('battleHistoryList');
    const history = gameState.battleStats.history.slice(0, 5);
    
    if (history.length === 0) {
        container.innerHTML = '<p style="color: var(--cyan); text-align: center;">Nenhuma batalha registrada</p>';
        return;
    }
    
    container.innerHTML = history.map(battle => `
        <div class="history-item ${battle.winner === battle.player ? 'win' : 'loss'}">
            <div>
                <strong>${battle.player}</strong> vs <strong>${battle.opponent}</strong>
                <div style="font-size: 0.8rem; color: var(--light-gray);">
                    ${new Date(battle.date).toLocaleDateString()}
                </div>
            </div>
            <div style="font-weight: bold; color: ${battle.winner === battle.player ? 'var(--success)' : 'var(--error)'}">
                ${battle.winner === battle.player ? '🏆' : '💀'}
            </div>
        </div>
    `).join('');
}

// ===== SISTEMA DE COLECÃO =====
function updateCollection() {
    const collectionGrid = document.getElementById('collectionGrid');
    const filterType = document.getElementById('filterType').value;
    const filterSort = document.getElementById('filterSort').value;
    const searchQuery = document.getElementById('searchCards').value.toLowerCase();
    
    // Filtrar cartas
    let filteredCards = [...gameState.cards];
    
    if (filterType !== 'all') {
        filteredCards = filteredCards.filter(card => card.type === filterType);
    }
    
    if (searchQuery) {
        filteredCards = filteredCards.filter(card => 
            card.name.toLowerCase().includes(searchQuery) || 
            card.story.toLowerCase().includes(searchQuery)
        );
    }
    
    // Ordenar cartas
    switch(filterSort) {
        case 'newest':
            filteredCards.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
        case 'oldest':
            filteredCards.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            break;
        case 'strongest':
            filteredCards.sort((a, b) => (b.attack + b.defense + b.speed) - (a.attack + a.defense + a.speed));
            break;
        case 'weakest':
            filteredCards.sort((a, b) => (a.attack + a.defense + a.speed) - (b.attack + b.defense + b.speed));
            break;
        case 'name':
            filteredCards.sort((a, b) => a.name.localeCompare(b.name));
            break;
    }
    
    // Atualizar contadores
    document.getElementById('totalCards').textContent = gameState.cards.length;
    document.getElementById('totalWins').textContent = gameState.battleStats.wins;
    document.getElementById('rareCards').textContent = gameState.cards.filter(c => c.rarity === 'rare' || c.rarity === 'epic' || c.rarity === 'legendary').length;
    document.getElementById('totalPower').textContent = gameState.cards.reduce((sum, card) => sum + card.attack + card.defense + card.speed, 0);
    
    document.getElementById('showingCount').textContent = filteredCards.length;
    document.getElementById('totalCount').textContent = gameState.cards.length;
    
    // Atualizar header
    document.getElementById('totalCardsHeader').textContent = gameState.cards.length;
    document.getElementById('totalWinsHeader').textContent = gameState.battleStats.wins;
    
    // Renderizar grid
    if (filteredCards.length === 0) {
        collectionGrid.innerHTML = `
            <div class="empty-collection">
                <div class="empty-icon">
                    <i class="fas fa-book-open"></i>
                </div>
                <h3>Nenhuma carta encontrada</h3>
                <p>Tente mudar os filtros ou criar uma nova carta</p>
                <button class="btn-secondary" onclick="document.querySelector('[data-tab=\"create\"]').click()">
                    <i class="fas fa-plus"></i> Criar Nova Carta
                </button>
            </div>
        `;
    } else {
        collectionGrid.innerHTML = filteredCards.map(card => createCardHTML(card, true)).join('');
    }
    
    // Adicionar listeners de filtro
    document.getElementById('filterType').addEventListener('change', updateCollection);
    document.getElementById('filterSort').addEventListener('change', updateCollection);
    document.getElementById('searchCards').addEventListener('input', updateCollection);
    
    // Exportar coleção
    document.getElementById('exportCollection').addEventListener('click', exportCollection);
}

function selectCardForBattle(cardId) {
    // Mudar para aba de batalha
    document.querySelector('[data-tab="battle"]').click();
    
    // Selecionar carta do jogador
    document.getElementById('playerCardSelect').value = cardId;
    updateBattleCard(cardId, 'player');
    
    // Selecionar oponente aleatório
    const otherCards = gameState.cards.filter(c => c.id !== cardId);
    if (otherCards.length > 0) {
        const randomOpponent = otherCards[Math.floor(Math.random() * otherCards.length)];
        document.getElementById('opponentCardSelect').value = randomOpponent.id;
        updateBattleCard(randomOpponent.id, 'opponent');
    }
    
    checkBattleReady();
    showNotification('Carta selecionada para batalha!', 'info');
}

function deleteCard(cardId) {
    if (confirm('Tem certeza que deseja excluir esta carta? Esta ação não pode ser desfeita.')) {
        gameState.cards = gameState.cards.filter(card => card.id !== cardId);
        saveGameState();
        updateCollection();
        updateBattleSelectors();
        updateTradeSelectors();
        updateStatsDisplay();
        showNotification('Carta excluída permanentemente!', 'success');
    }
}

function exportCollection() {
    const collectionData = {
        version: '2.0',
        exportedAt: new Date().toISOString(),
        totalCards: gameState.cards.length,
        cards: gameState.cards
    };
    
    const dataStr = JSON.stringify(collectionData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `mythic-cards-collection-${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    showNotification('Coleção exportada com sucesso!', 'success');
}

// ===== SISTEMA DE TROCAS =====
function initializeTrade() {
    const shareBtn = document.getElementById('shareCard');
    const importBtn = document.getElementById('importCard');
    const pasteBtn = document.getElementById('pasteFromClipboard');
    const refreshBtn = document.getElementById('refreshMarketplace');
    
    shareBtn.addEventListener('click', shareCard);
    importBtn.addEventListener('click', importCard);
    pasteBtn.addEventListener('click', pasteFromClipboard);
    refreshBtn.addEventListener('click', loadMarketplace);
    
    // Filtros do marketplace
    document.querySelectorAll('.marketplace-controls button').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.marketplace-controls button').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            filterMarketplace(this.dataset.filter);
        });
    });
}

function updateTradeSelectors() {
    const shareSelect = document.getElementById('shareCardSelect');
    
    const options = gameState.cards.map(card => 
        `<option value="${card.id}">${card.name} (${card.rarity.toUpperCase()})</option>`
    ).join('');
    
    shareSelect.innerHTML = '<option value="">Escolha uma carta...</option>' + options;
}

function shareCard() {
    const cardId = parseInt(document.getElementById('shareCardSelect').value);
    const card = gameState.cards.find(c => c.id === cardId);
    
    if (!card) {
        showNotification('Selecione uma carta para compartilhar!', 'error');
        return;
    }
    
    // Configurações de compartilhamento
    const allowCopy = document.getElementById('allowCopy').checked;
    const allowTrade = document.getElementById('allowTrade').checked;
    const expireLink = document.getElementById('expireLink').checked;
    
    // Criar dados da carta
    const shareData = {
        card: {
            ...card,
            isTraded: true,
            sharedAt: new Date().toISOString(),
            originalOwner: 'user' // Em uma versão real, seria um ID de usuário
        },
        permissions: {
            allowCopy,
            allowTrade,
            expires: expireLink ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() : null
        }
    };
    
    // Codificar
    const encodedData = btoa(encodeURIComponent(JSON.stringify(shareData)));
    const shareUrl = `${window.location.origin}${window.location.pathname}?import=${encodedData}`;
    
    // Mostrar resultado
    const shareResult = document.getElementById('shareResult');
    shareResult.innerHTML = `
        <div class="share-success">
            <p style="color: var(--success); font-weight: bold; margin-bottom: 0.5rem;">
                <i class="fas fa-check-circle"></i> Link gerado com sucesso!
            </p>
            <div class="share-url">
                <input type="text" readonly value="${shareUrl}" id="shareUrlInput">
                <button onclick="copyShareUrl()" class="btn-small">
                    <i class="fas fa-copy"></i>
                </button>
            </div>
            <div style="margin-top: 1rem; font-size: 0.9rem; color: var(--cyan);">
                <p><i class="fas fa-info-circle"></i> Este link contém sua carta "${card.name}"</p>
                <p>Compartilhe com amigos para trocas!</p>
            </div>
        </div>
    `;
    shareResult.classList.remove('hidden');
    
    showNotification('Link de compartilhamento gerado!', 'success');
}

function copyShareUrl() {
    const input = document.getElementById('shareUrlInput');
    input.select();
    document.execCommand('copy');
    showNotification('Link copiado para a área de transferência!', 'success');
}

function pasteFromClipboard() {
    navigator.clipboard.readText()
        .then(text => {
            document.getElementById('importData').value = text;
            showNotification('Texto colado da área de transferência!', 'success');
        })
        .catch(err => {
            showNotification('Não foi possível acessar a área de transferência', 'error');
        });
}

function importCard() {
    const importData = document.getElementById('importData').value.trim();
    
    if (!importData) {
        showNotification('Cole um código ou link de carta para importar!', 'error');
        return;
    }
    
    try {
        // Extrair dados do URL ou código direto
        let encodedData = importData;
        
        // Se for uma URL, extrair o parâmetro de importação
        if (importData.includes('?import=')) {
            const urlParams = new URL(importData).searchParams;
            encodedData = urlParams.get('import');
        }
        
        // Decodificar
        const decodedData = decodeURIComponent(atob(encodedData));
        const importInfo = JSON.parse(decodedData);
        
        // Validar
        if (!importInfo.card || !importInfo.card.name) {
            throw new Error('Dados de importação inválidos');
        }
        
        // Verificar expiração
        if (importInfo.permissions?.expires && new Date(importInfo.permissions.expires) < new Date()) {
            showNotification('Este link de importação expirou!', 'error');
            return;
        }
        
        // Verificar permissão de cópia
        if (!importInfo.permissions?.allowCopy) {
            showNotification('Esta carta não permite cópia!', 'error');
            return;
        }
        
        const importedCard = importInfo.card;
        
        // Criar nova carta
        const newCard = {
            ...importedCard,
            id: Date.now(),
            importedAt: new Date().toISOString(),
            isTraded: true
        };
        
        // Adicionar à coleção
        gameState.cards.push(newCard);
        saveGameState();
        
        // Mostrar resultado
        const importResult = document.getElementById('importResult');
        importResult.innerHTML = `
            <div class="import-success">
                <p style="color: var(--success); font-weight: bold;">
                    <i class="fas fa-check-circle"></i> Carta importada com sucesso!
                </p>
                <p style="margin-top: 0.5rem;">
                    <strong>${newCard.name}</strong> foi adicionada à sua coleção.
                </p>
                <p style="color: var(--warning); font-size: 0.9rem; margin-top: 0.5rem;">
                    <i class="fas fa-exclamation-triangle"></i>
                    Cartas importadas são marcadas como "trocadas".
                </p>
            </div>
        `;
        importResult.classList.remove('hidden');
        
        // Limpar campo
        document.getElementById('importData').value = '';
        
        // Atualizar tudo
        updateCollection();
        updateBattleSelectors();
        updateTradeSelectors();
        updateStatsDisplay();
        
        showNotification(`"${newCard.name}" importada com sucesso!`, 'success');
        
    } catch (error) {
        console.error('Import error:', error);
        showNotification('Código de importação inválido ou corrompido!', 'error');
    }
}

function loadMarketplace() {
    const container = document.getElementById('marketplaceGrid');
    
    // Em uma versão real, isso buscaria de um servidor
    // Por enquanto, mostrar cartas da coleção marcadas como tradáveis
    const tradableCards = gameState.cards.filter(card => card.isTraded);
    
    // Atualizar estatísticas
    document.getElementById('onlineTraders').textContent = Math.floor(Math.random() * 50) + 5;
    document.getElementById('availableTrades').textContent = tradableCards.length;
    
    if (tradableCards.length === 0) {
        container.innerHTML = `
            <div class="empty-marketplace">
                <i class="fas fa-store-slash"></i>
                <h3>Mercado Vazio</h3>
                <p>Nenhuma carta disponível para troca no momento</p>
                <p style="color: var(--light-gray); font-size: 0.9rem; margin-top: 0.5rem;">
                    Compartilhe cartas para que elas apareçam aqui!
                </p>
            </div>
        `;
    } else {
        container.innerHTML = tradableCards.map(card => `
            <div class="marketplace-item" data-type="${card.type}" data-rarity="${card.rarity}">
                <div class="marketplace-card">
                    <div class="marketplace-card-header">
                        <span class="marketplace-card-name">${card.name}</span>
                        <span class="marketplace-card-type">${GameConfig.CARD_TYPES[card.type].icon}</span>
                    </div>
                    <div class="marketplace-card-stats">
                        <span>⚔️ ${card.attack}</span>
                        <span>🛡️ ${card.defense}</span>
                        <span>⚡ ${card.speed}</span>
                    </div>
                    <button class="btn-small" onclick="importMarketplaceCard(${card.id})">
                        <i class="fas fa-download"></i> Importar
                    </button>
                </div>
            </div>
        `).join('');
    }
}

function filterMarketplace(filter) {
    const items = document.querySelectorAll('.marketplace-item');
    
    items.forEach(item => {
        if (filter === 'all' || item.dataset.type === filter || item.dataset.rarity === filter) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

function importMarketplaceCard(cardId) {
    const card = gameState.cards.find(c => c.id === cardId);
    if (card) {
        // Simular importação
        document.getElementById('importData').value = JSON.stringify({
            card: card,
            permissions: { allowCopy: true, allowTrade: true }
        });
        showNotification('Carta do mercado pronta para importação!', 'info');
    }
}

// ===== SISTEMA DE REGRAS =====
function initializeRules() {
    // Implementação simples - a seção já está estática
}

// ===== UTILIDADES =====
function updateStatsDisplay() {
    // Atualiza todos os displays de estatísticas
    updateCollection(); // Isso já atualiza muitas estatísticas
    
    // Atualizar header
    document.getElementById('totalCardsHeader').textContent = gameState.cards.length;
    document.getElementById('totalWinsHeader').textContent = gameState.battleStats.wins;
}

function saveGameState() {
    localStorage.setItem('mythicCards', JSON.stringify(gameState.cards));
    localStorage.setItem('battleStats', JSON.stringify(gameState.battleStats));
    localStorage.setItem('gameSettings', JSON.stringify(gameState.settings));
}

function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    const icon = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    }[type];
    
    notification.innerHTML = `
        <i class="${icon}"></i>
        <span>${message}</span>
    `;
    notification.className = `notification ${type}`;
    notification.classList.remove('hidden');
    
    // Auto-remove
    setTimeout(() => {
        notification.classList.add('hidden');
    }, 3000);
}

function resetGame() {
    if (confirm('Tem certeza que deseja reiniciar o jogo? TODOS os dados serão perdidos!')) {
        localStorage.clear();
        gameState = {
            cards: [],
            battleStats: { wins: 0, losses: 0, history: [] },
            settings: { volume: 0.5, animations: true, theme: 'blue' }
        };
        
        initializeApp();
        showNotification('Jogo reiniciado com sucesso!', 'success');
    }
}

function loadSampleCards() {
    const sampleCards = [
        {
            id: 1,
            name: "Dragão de Cristal",
            story: "Um antigo dragão cujas escamas brilham como cristais sob a luz da lua. Dizem que seu sopro pode congelar até as almas mais corajosas.",
            attack: 85,
            defense: 70,
            speed: 45,
            type: "beast",
            power: 67,
            rarity: "epic",
            createdAt: new Date().toISOString(),
            battles: { wins: 3, losses: 1 },
            isTraded: false
        },
        {
            id: 2,
            name: "Arcanista das Sombras",
            story: "Mestre das artes arcanas proibidas, capaz de dobrar a realidade ao seu redor e convocar criaturas das profundezas.",
            attack: 60,
            defense: 40,
            speed: 80,
            type: "mage",
            power: 60,
            rarity: "rare",
            createdAt: new Date().toISOString(),
            battles: { wins: 5, losses: 2 },
            isTraded: true
        },
        {
            id: 3,
            name: "Guardião da Aurora",
            story: "Paladino abençoado pelos deuses da luz, sua armadura brilha como o nascer do sol e sua espada nunca falha contra o mal.",
            attack: 70,
            defense: 85,
            speed: 25,
            type: "warrior",
            power: 60,
            rarity: "rare",
            createdAt: new Date().toISOString(),
            battles: { wins: 2, losses: 3 },
            isTraded: false
        }
    ];
    
    gameState.cards = sampleCards;
    saveGameState();
    showNotification('Cartas de exemplo carregadas!', 'info');
}

function createParticles() {
    const container = document.getElementById('particles');
    const particleCount = 50;
    
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.style.position = 'absolute';
        particle.style.width = Math.random() * 3 + 1 + 'px';
        particle.style.height = particle.style.width;
        particle.style.background = `rgba(0, 229, 255, ${Math.random() * 0.3 + 0.1})`;
        particle.style.borderRadius = '50%';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = Math.random() * 100 + '%';
        
        // Animação
        const duration = Math.random() * 20 + 10;
        const delay = Math.random() * 5;
        particle.style.animation = `float ${duration}s ease-in-out ${delay}s infinite alternate`;
        
        container.appendChild(particle);
    }
    
    // Adicionar CSS da animação
    const style = document.createElement('style');
    style.textContent = `
        @keyframes float {
            0%, 100% { transform: translate(0, 0) scale(1); opacity: 0.3; }
            25% { transform: translate(20px, -20px) scale(1.2); opacity: 0.6; }
            50% { transform: translate(-15px, 15px) scale(0.8); opacity: 0.2; }
            75% { transform: translate(-20px, -20px) scale(1.1); opacity: 0.5; }
        }
    `;
    document.head.appendChild(style);
}

// ===== INICIALIZAÇÃO FINAL =====
// Adicionar CSS para raridade
document.head.insertAdjacentHTML('beforeend', `
    <style>
        .card-rarity {
            position: absolute;
            top: 10px;
            right: 10px;
            padding: 2px 8px;
            border-radius: 12px;
            font-size: 0.7rem;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 1px;
            z-index: 2;
        }
        
        .card-rarity.common {
            background: rgba(255, 255, 255, 0.1);
            color: #aaa;
            border: 1px solid #666;
        }
        
        .card-rarity.rare {
            background: linear-gradient(45deg, #2962ff, #00b8d4);
            color: white;
            border: 1px solid #00b8d4;
            text-shadow: 0 0 5px rgba(0, 184, 212, 0.5);
        }
        
        .card-rarity.epic {
            background: linear-gradient(45deg, #8b5cf6, #ec4899);
            color: white;
            border: 1px solid #ec4899;
            text-shadow: 0 0 5px rgba(236, 72, 153, 0.5);
        }
        
        .card-rarity.legendary {
            background: linear-gradient(45deg, #ffd700, #ff9800);
            color: black;
            border: 1px solid #ffd700;
            text-shadow: 0 0 5px rgba(255, 215, 0, 0.5);
            animation: legendaryGlow 2s ease-in-out infinite alternate;
        }
        
        @keyframes legendaryGlow {
            from { box-shadow: 0 0 5px rgba(255, 215, 0, 0.5); }
            to { box-shadow: 0 0 15px rgba(255, 215, 0, 0.8); }
        }
        
        .abilities-display {
            background: rgba(10, 10, 42, 0.5);
            border-radius: var(--border-radius-sm);
            padding: 0.75rem;
            font-size: 0.85rem;
            border-left: 3px solid var(--electric-blue);
        }
        
        .abilities-display strong {
            color: var(--neon-blue);
            display: block;
            margin-bottom: 0.25rem;
        }
        
        .share-url {
            display: flex;
            gap: 0.5rem;
            margin: 0.5rem 0;
        }
        
        .share-url input {
            flex: 1;
            padding: 0.5rem;
            background: rgba(10, 10, 42, 0.8);
            border: 1px solid var(--blue);
            border-radius: var(--border-radius-sm);
            color: var(--white);
            font-family: monospace;
            font-size: 0.85rem;
        }
        
        .marketplace-item {
            transition: transform 0.3s ease;
        }
        
        .marketplace-item:hover {
            transform: translateY(-5px);
        }
        
        .marketplace-card {
            background: rgba(26, 35, 126, 0.3);
            border: 2px solid var(--electric-blue);
            border-radius: var(--border-radius-md);
            padding: 1rem;
            text-align: center;
        }
        
        .marketplace-card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 0.5rem;
        }
        
        .marketplace-card-name {
            font-weight: bold;
            color: var(--gold);
        }
        
        .marketplace-card-type {
            font-size: 1.2rem;
        }
        
        .marketplace-card-stats {
            display: flex;
            justify-content: space-around;
            margin: 0.75rem 0;
            color: var(--cyan);
            font-size: 0.9rem;
        }
    </style>
`);