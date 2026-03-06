const axios = require('axios');
const fs = require('fs');
const path = require('path');

let itemDatabase = {};
let championDatabase = {};

async function loadData() {
    try {
        const itemRes = await axios.get('https://ddragon.leagueoflegends.com/cdn/14.5.1/data/en_US/item.json');
        itemDatabase = itemRes.data.data;
        const champRes = await axios.get('https://ddragon.leagueoflegends.com/cdn/14.5.1/data/en_US/championFull.json');
        championDatabase = champRes.data.data;
    } catch (e) { console.error(e); }
}

async function getLiveGameData(isTestMode = false, recommendedItems = [3020, 3089]) {
    if (Object.keys(itemDatabase).length === 0) await loadData();
    let data;
    try {
        if (isTestMode) {
            data = JSON.parse(fs.readFileSync(path.join(__dirname, '../test-data.json')));
        } else {
            const res = await axios.get('https://127.0.0.1:2999/liveclientdata/allgamedata', { 
                httpsAgent: new (require('https').Agent)({ rejectUnauthorized: false }) 
            });
            data = res.data;
        }
    } catch (e) { return null; }

    if (!data || !data.activePlayer) return null;

    const activePlayer = data.activePlayer;
    const gameTime = Math.floor(data.gameData.gameTime || 0);
    const myTeam = (activePlayer.team || "ORDER").toUpperCase();
    const cs = (activePlayer.scores && activePlayer.scores.creepScore) ? activePlayer.scores.creepScore : 0;
    const csMin = gameTime > 30 ? (cs / (gameTime / 60)).toFixed(1) : "0.0";

    const enemies = (data.allPlayers || []).filter(p => (p.team || "").toUpperCase() !== myTeam).map(p => {
        const cleanName = p.championName.replace(/[^a-zA-Z0-9]/g, '');
        const champData = championDatabase[cleanName];
        const ult = (champData && champData.spells) ? champData.spells[3] : null;
        return {
            championName: p.championName,
            level: p.level,
            isDead: p.isDead,
            spells: {
                s1: p.summonerSpells.summonerSpellOne.displayName,
                s2: p.summonerSpells.summonerSpellTwo.displayName
            },
            ultCDs: ult ? ult.cooldown : [120, 100, 80],
            ultIcon: ult ? ult.image.full : ""
        };
    });

    const me = (data.allPlayers || []).find(p => (p.team || "").toUpperCase() === myTeam) || { championName: "Lux" };

    return {
        time: gameTime, gold: Math.floor(activePlayer.currentGold), csMin,
        myChamp: me.championName, enemies,
        nextItemInfo: getNextItem(activePlayer.items, activePlayer.currentGold, recommendedItems),
        timers: getJungleTimers(gameTime)
    };
}

function getNextItem(myItemsRaw, gold, recs) {
    const ids = (myItemsRaw || []).map(i => i.itemID);
    const next = recs.find(id => !ids.includes(id));
    if (!next || !itemDatabase[next]) return null;
    return { id: next, status: (itemDatabase[next].gold.total - gold) <= 0 ? "BUY" : `-${Math.floor(itemDatabase[next].gold.total - gold)}g` };
}

function getJungleTimers(time) {
    const list = [
        { name: "Buffs", spawn: 90, sym: "⚔️" },
        { name: "Aronguejo", spawn: 210, sym: "🦀" },
        { name: "Dragão", spawn: 300, sym: "🐉" },
        { name: "Barão", spawn: 840, sym: "🐲" }
    ];
    const barrTime = 840 - time;
    list.push({ name: "Barricada", status: barrTime > 0 ? `${Math.floor(barrTime/60)}m` : "OFF", sym: "🧱", active: barrTime < 60 && barrTime > 0 });
    return list.map(o => ({
        sym: o.sym,
        status: o.status || (o.spawn - time > 0 ? `${o.spawn - time}s` : "VIVO"),
        active: o.active || (o.spawn - time <= 30 && o.spawn - time > 0)
    }));
}

module.exports = { getLiveGameData };