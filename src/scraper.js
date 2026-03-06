const axios = require('axios');
const cheerio = require('cheerio');

async function getUggData(championName, role = 'middle') {
    try {
        const url = `https://u.gg/lol/champions/${championName.toLowerCase().replace(/[^a-z0-9]/g, '')}/build?role=${role}`;
        const { data } = await axios.get(url);
        const $ = cheerio.load(data);

        // Captura Runas (IDs)
        const selectedPerkIds = [];
        $('.perk-active img').each((i, el) => {
            const match = $(el).attr('src').match(/(\d+)\.png/);
            if (match) selectedPerkIds.push(parseInt(match[1]));
        });

        // Captura Itens (IDs do U.GG nas URLs das imagens)
        const recommendedItems = [];
        $('.recommended-build img').each((i, el) => {
            const src = $(el).attr('src');
            const match = src.match(/item\/(\d+)\.png/);
            if (match) {
                const id = parseInt(match[1]);
                // Evita duplicatas (como poções e trinkets)
                if (!recommendedItems.includes(id)) recommendedItems.push(id);
            }
        });

        return {
            runes: selectedPerkIds.slice(0, 9),
            items: recommendedItems.slice(0, 6) // Pega os 6 principais itens da build
        };
    } catch (error) {
        console.error("Erro no Scraper:", error.message);
        return null;
    }
}

module.exports = { getUggData };