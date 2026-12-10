# README
Pelin ideana on käydä kolme eri tasoa läpi ja voittaa peli, ilman että hahmosi kuolee. Pelissä on erilaisia huoneita josta löytyy arkkuja, ja näistä voit kerätä esineitä jotka auttavat sinua pelissä. Saat kerätä esineet inventorioosi ja niitä käyttämällä saat lisää "hp" tai "shield". Jos otat osumaa näistä on hyötyä. Jokaisella tasolla on yksi vastustaja jonka voittaessa pääset etenemään seuraavalle tasolle.

Tärkeimmät ominaisuudet ja toiminnallisuus:
Tärkeimpiä ominaisuuksia pelissä on ??

## Sovelluksen käynnistäminen

Peliä voi pelata selaimessa:
https://dungeon-crawler-o4yq.onrender.com

Pelin voi käynnistää myös omalla koneella:

1. Lataa projekti GitHubista.
2. Avaa projektin kansio terminaalissa.
3. Asenna kirjastot: `pip install -r requirements.txt`
4. Käynnistä peli: `python -m flask --app proju run`
5. Avaa selaimessa http://127.0.0.1:5000. 

Työnjako:
Ella Wikman - JS(Pelin alusta), pelin taustat(arkkuhuoneethuoneet, käytävät, bossroom), musiikki (itse tehty), 
pelaaja ja vihollisten animaatiot, tavaroiden suunnittelu ja piirto, pelin ideointi
Sitana Silma - (volyymi/slider), pelin tausta(tyhjät huoneet)
Nici Makkonen - HTML, CSS(start-screen, HP, inventaario, start-btn, game-screen), Python(Flask), tavaroiden suunnittelu ja piirto, pelin ideointi
Aleksandr - CSS (end-screen), bossien suunnittelu, osa backendistä ja pelin julkaisu Renderissä

Käytetyt teknologiat:
- Python ja Flask: palvelin, joka tallentaa ja lataa pelin (/api/save, /api/state, /api/reset)​
- JavaScript ja canvas: pelin piirtäminen, liikkuminen, bossitaistelu ja hotbar​
- HTML ja CSS: aloitusnäyttö, HUD (HP- ja kilpipalkit) ja asetusvalikko​
- Git ja GitHub: koodin jakaminen tiimin kesken omilla haaroilla​
- bandlab musiikkia varten
- Procreate & IbispaintX visuaalisia asioita kuten päähahmo, tausta ja tavarat
