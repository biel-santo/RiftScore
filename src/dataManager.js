const axios = require('axios');

let championMap = {};

async function loadChampionData() {
    try {
        // Buscando a versão mais recente do patch
        const versions = await axios.get('https://ddragon.leagueoflegends.com/api/versions.json');
        const latest = versions.data[0];
        
        // Buscando dados dos campeões
        const url = `https://ddragon.leagueoflegends.com/cdn/${latest}/data/pt_BR/champion.json`;
        const { data } = await axios.get(url);
        
        const champions = data.data;
        for (let key in champions) {
            championMap[champions[key].key] = {
                id: key, // Nome (Ex: "Ahri")
                name: champions[key].name, // Nome formatado (Ex: "Aurelion Sol")
                icon: `https://ddragon.leagueoflegends.com/cdn/${latest}/img/champion/${key}.png`
            };
        }
        console.log("Mapeamento de campeões carregado!");
    } catch (e) {
        console.error("Erro ao carregar DataDragon:", e);
    }
}

function getChampionById(id) {
    return championMap[id.toString()];
}

module.exports = { loadChampionData, getChampionById };