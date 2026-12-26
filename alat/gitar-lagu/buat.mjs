// Makes public/gitar/lagu.json from OpenEWLD (github.com/00sapo/OpenEWLD, MIT): node alat/gitar-lagu/buat.mjs <folder of OpenEWLD>
// That collection is not used whole: its own check looks at one author per song and lets works of the 1940s through. A song is only listed here if it was published in 1930 or earlier AND everybody who wrote it, words and music, died in 1955 or earlier, or if nobody is known to have written it.
import fs from 'node:fs'; import path from 'node:path';
import {unzipXml} from '../../public/score.js'; import {dariXml} from '../../public/gitar/impor.js'; import {urai,tingkat} from '../../public/gitar/lagu.js';
const akar=process.argv[2]; if(!akar)throw Error('Sebutkan folder OpenEWLD.');
// folder | who wrote it, and when | another title | beats per minute
const RAKYAT='Lagu rakyat Amerika', DAFTAR=`
Alouette|Lagu rakyat Kanada
Banks_of_the_Ohio|${RAKYAT}
Careless_Love|${RAKYAT}
Coventry_Carol|Lagu Natal Inggris, abad 16
Didn't_My_Lord_Deliver_Daniel|Spiritual Afrika-Amerika
Drink_to_Me_Only_with_Thine_Eyes|Ben Jonson, lagu rakyat Inggris
For_He's_a_Jolly_Good_Fellow|Lagu rakyat Inggris
Frankie_and_Johnny|${RAKYAT}
Go_Tell_It_on_the_Mountain|Spiritual Afrika-Amerika
He's_Got_the_Whole_World_in_His_Hands|Spiritual Afrika-Amerika
I_Saw_Three_Ships|Lagu Natal Inggris
Joshua_Fit_the_Battle_of_Jericho|Spiritual Afrika-Amerika
Let_Us_Break_Bread_Together|Spiritual Afrika-Amerika
Loch_Lomond|Lagu rakyat Skotlandia
Mademoiselle_from_Armentières|Lagu tentara, 1915
Molly_Malone|Lagu rakyat Irlandia
O_Christmas_Tree|Lagu rakyat Jerman
On_Top_of_Old_Smoky|${RAKYAT}
Polly_Wolly_Doodle|${RAKYAT}
Red_River_Valley|${RAKYAT}
Santa_Lucia|Teodoro Cottrau, lagu rakyat Napoli
Satan,_Your_Kingdom_Must_Come_Down|Spiritual Afrika-Amerika
Scarborough_Fair|Lagu rakyat Inggris
Shady_Grove|${RAKYAT}
Shenandoah|${RAKYAT}
Sometimes_I_Feel_Like_a_Motherless_Child|Spiritual Afrika-Amerika
Swing_Low,_Sweet_Chariot|Wallace Willis
The_Black_Velvet_Band|Lagu rakyat Irlandia
The_Holly_and_the_Ivy|Lagu Natal Inggris
The_Prisoner's_Song|Lagu rakyat Amerika, 1924
The_Quartermaster's_Stores|Lagu tentara Inggris
The_Wild_Colonial_Boy|Lagu rakyat Australia
The_Wild_Rover|Lagu rakyat Irlandia
There_Is_a_Tavern_in_the_Town|${RAKYAT}
We_Wish_You_a_Merry_Christmas|Lagu Natal Inggris
Were_You_There_When_They_Crucified_My_Lord|Spiritual Afrika-Amerika
Wexford_Carol|Lagu Natal Irlandia
What_Shall_We_Do_with_a_Drunken_Sailor?|Lagu pelaut
À_la_claire_fontaine|Lagu rakyat Prancis
Guter_Mond,_du_gehst_so_stille|Lagu rakyat Jerman
Up_on_the_Housetop|Benjamin Hanby, 1864
How_Can_I_Keep_from_Singing?|Robert Lowry, 1868
Rock_of_Ages|Augustus Toplady, Thomas Hastings
Onward,_Christian_Soldiers|Sabine Baring-Gould, Arthur Sullivan
Hark!_The_Herald_Angels_Sing|Charles Wesley, Felix Mendelssohn
I_Heard_the_Bells_on_Christmas_Day|Henry W. Longfellow, John B. Calkin
Angels_We_Have_Heard_on_High|Lagu Natal Prancis
Angels_from_the_Realms_of_Glory|James Montgomery, Henry Smart
In_the_Bleak_Midwinter|Christina Rossetti, Gustav Holst
It_Came_upon_the_Midnight_Clear|Edmund Sears, Richard Willis
Joy_to_the_World|Isaac Watts, Lowell Mason
Jingle_Bells|James Pierpont, 1857
We_Three_Kings|John Henry Hopkins Jr., 1857
What_Child_Is_This?|William C. Dix, lagu rakyat Inggris|What Child Is This? (Greensleeves)
O_Come,_All_Ye_Faithful|John F. Wade, Frederick Oakeley
O_Little_Town_of_Bethlehem|Phillips Brooks, Lewis Redner
Bring_a_Torch,_Jeanette,_Isabella|Lagu Natal Prancis
Good_King_Wenceslas|John Mason Neale, lagu abad 13
Good_Christian_Men,_Rejoice|John Mason Neale, lagu abad 14
O_Sacred_Head,_Now_Wounded|James W. Alexander, Hans Leo Hassler
Nearer,_My_God,_to_Thee|Sarah F. Adams, Lowell Mason
What_a_Friend_We_Have_in_Jesus|Joseph M. Scriven, Charles Converse
Sweet_Hour_of_Prayer|William Walford, William Bradbury
Life's_Railway_to_Heaven|M. E. Abbey, Charles D. Tillman
In_the_Garden|C. Austin Miles, 1912
The_Holy_City|Frederic Weatherly, Michael Maybrick
Beautiful_Isle_of_Somewhere|Jessie Pounds, John Fearis
Whispering_Hope|Septimus Winner, 1868
Calon_Lân|Gwyrosydd, John Hughes
Jerusalem|William Blake, Hubert Parry
Danny_Boy|Frederic Weatherly, lagu rakyat Irlandia
Annie_Laurie|William Douglas, Alicia Scott
The_Ash_Grove|Thomas Oliphant, lagu rakyat Wales
The_Skye_Boat_Song|Harold Boulton, lagu rakyat Skotlandia
Oh!_Susanna|Stephen Foster, 1848
Beautiful_Dreamer|Stephen Foster, 1864
Hard_Times_Come_Again_No_More|Stephen Foster, 1854
Jeanie_with_the_Light_Brown_Hair|Stephen Foster, 1854
Gwine_to_Run_All_Night,_or_De_Camptown_Races|Stephen Foster, 1850|Camptown Races
The_Little_Brown_Jug|Joseph Winner, 1869|Little Brown Jug
Home_Sweet_Home|John H. Payne, Henry Bishop
Home_on_the_Range|Brewster Higley, Daniel Kelley
I'll_Take_You_Home_Again,_Kathleen|Thomas Westendorf, 1875
Silver_Threads_Among_the_Gold|Eben Rexford, H. P. Danks
When_You_and_I_Were_Young,_Maggie|George W. Johnson, James Butterfield
Battle_Hymn_of_the_Republic|Julia Ward Howe, William Steffe
The_Battle_Cry_of_Freedom|George F. Root, 1862
America_the_Beautiful|Katharine Lee Bates, Samuel Ward
Aloha_Oe|Ratu Liliuokalani, Hawaii, 1878|Aloha ʻOe
Waltzing_Matilda|Banjo Paterson, Christina Macpherson
La_Marseillaise|Rouget de Lisle, 1792
L'Internationale|Eugène Pottier, Pierre De Geyter
Le_temps_des_cerises|Jean-Baptiste Clément, Antoine Renard
Funiculì_funiculà|Peppino Turco, Luigi Denza
Ciribiribin|Carlo Tiochet, Alberto Pestalozza
Core_'ngrato|Riccardo Cordiferro, Salvatore Cardillo
Daisy_Bell_(Bicycle_Built_for_Two)|Harry Dacre, 1892
After_the_Ball|Charles K. Harris, 1892
The_Band_Played_On|John F. Palmer, Charles B. Ward
The_Daring_Young_Man_on_the_Flying_Trapeze|George Leybourne, Gaston Lyle
When_You_Were_Sweet_Sixteen|James Thornton, 1898
On_the_Banks_of_the_Wabash,_Far_Away|Paul Dresser, 1897
My_Gal_Sal|Paul Dresser, 1905
My_Wild_Irish_Rose|Chauncey Olcott, 1899
A_Bird_in_a_Gilded_Cage|Arthur Lamb, Harry Von Tilzer
Bill_Bailey,_Won't_You_Please_Come_Home?|Hughie Cannon, 1902
Ida!_Sweet_as_Apple_Cider|Eddie Leonard, 1903
Toyland|Glen MacDonough, Victor Herbert
Wait_Till_the_Sun_Shines_Nellie|Andrew Sterling, Harry Von Tilzer
In_My_Merry_Oldsmobile|Vincent Bryan, Gus Edwards
In_the_Shade_of_the_Old_Apple_Tree|Harry Williams, Egbert Van Alstyne
Kiss_Me_Again|Henry Blossom, Victor Herbert
Waiting_at_the_Church|Fred W. Leigh, Henry Pether
School_Days|Will Cobb, Gus Edwards
By_the_Light_of_the_Silvery_Moon|Edward Madden, Gus Edwards
I'm_Falling_in_Love_with_Someone|Rida Johnson Young, Victor Herbert
Ah!_Sweet_Mystery_of_Life|Rida Johnson Young, Victor Herbert
Let_Me_Call_You_Sweetheart|Beth Slater Whitson, Leo Friedman
Because|Edward Teschemacher, Guy d'Hardelot
Yankee_Doodle_Boy|George M. Cohan, 1904
Give_My_Regards_to_Broadway|George M. Cohan, 1904
Mary's_a_Grand_Old_Name|George M. Cohan, 1905
Over_There|George M. Cohan, 1917
My_Old_Dutch|Albert Chevalier, Charles Ingle
Daddy_Wouldn't_Buy_Me_a_Bow-Wow|Joseph Tabrar, 1892
Row,_Row,_Row|William Jerome, Jimmy Monaco
Who_Were_You_with_Last_Night|Fred Godfrey, Mark Sheridan
Hello,_Hello,_Who's_Your_Lady_Friend|Worton David, Bert Lee, Harry Fragson
Don't_Dilly_Dally_on_the_Way|Charles Collins, Fred W. Leigh
Ballin'_the_Jack|Jim Burris, Chris Smith
You_Made_Me_Love_You|Joseph McCarthy, Jimmy Monaco
When_You_Wore_a_Tulip_and_I_Wore_a_Big_Red_Rose|Jack Mahoney, Percy Wenrich
They_Didn't_Believe_Me|Herbert Reynolds, Jerome Kern
Keep_the_Home_Fires_Burning_('Till_the_Boys_Come_Home)|Lena Ford, Ivor Novello
M-O-T-H-E-R_(A_Word_That_Means_the_World_to_Me)|Howard Johnson, Theodore Morse
Pack_Up_Your_Troubles_in_Your_Old_Kit_Bag_and_Smile,_Smile,_Smile!|George dan Felix Powell, 1915|Pack Up Your Troubles
If_You_Were_the_Only_Girl_(In_the_World)|Clifford Grey, Nat D. Ayer
What_Do_You_Want_to_Make_Those_Eyes_at_Me_For?|Joseph McCarthy, Howard Johnson, Jimmy Monaco
Pretty_Baby|Gus Kahn, Tony Jackson, Egbert Van Alstyne
Memories|Gus Kahn, Egbert Van Alstyne
She_Wore_a_Yellow_Ribbon|George A. Norton, 1917
Till_We_Meet_Again|Raymond Egan, Richard Whiting
Smilin'_Through|Arthur A. Penn, 1919
Look_for_the_Silver_Lining|B. G. DeSylva, Jerome Kern
Avalon|Al Jolson, B. G. DeSylva, Vincent Rose
Rose_of_Washington_Square|Ballard MacDonald, James Hanley
Ain't_We_Got_Fun|Gus Kahn, Raymond Egan, Richard Whiting
Second_Hand_Rose|Grant Clarke, James Hanley
Three_O'Clock_in_the_Morning|Dorothy Terriss, Julián Robledo
Carolina_in_the_Morning|Gus Kahn, Walter Donaldson
My_Buddy|Gus Kahn, Walter Donaldson
A_Kiss_in_the_Dark|B. G. DeSylva, Victor Herbert
Marcheta|Victor Schertzinger, 1913
Nobody_Knows_You_When_You're_down_and_Out|Jimmie Cox, 1923
Somebody_Loves_Me|B. G. DeSylva, Ballard MacDonald, George Gershwin
Do_It_Again|B. G. DeSylva, George Gershwin
Deep_in_My_Heart,_Dear|Dorothy Donnelly, Sigmund Romberg
Yes_Sir,_That's_My_Baby|Gus Kahn, Walter Donaldson
I_Wonder_Where_My_Baby_Is_Tonight|Gus Kahn, Walter Donaldson
Moonlight_and_Roses|Ben Black, Neil Moret, Edwin Lemare
Charmaine|Erno Rapee, Lew Pollack
If_I_Could_Be_with_You_(One_Hour_Tonight)|Henry Creamer, James P. Johnson
Trouble_in_Mind_Blues|Richard M. Jones, 1924|Trouble in Mind
My_Blue_Heaven|George Whiting, Walter Donaldson
At_Sundown|Walter Donaldson, 1927
Chloe|Gus Kahn, Neil Moret
Love_Me_or_Leave_Me|Gus Kahn, Walter Donaldson
Makin'_Whoopee!|Gus Kahn, Walter Donaldson
I'll_Get_By_(As_Long_as_I_Have_You)|Roy Turk, Fred Ahlert
She's_Funny_That_Way|Richard Whiting, Neil Moret
Mean_to_Me|Roy Turk, Fred Ahlert
Little_White_Lies|Walter Donaldson, 1930
You're_Driving_Me_Crazy_(What_Did_I_Do?)|Walter Donaldson, 1930
`.trim().split('\n').map(l=>l.split('|'));
// typing mistakes in the words of the collection: song: wrong > right; a space also stands for two words on one beat
const SALAH=Object.fromEntries(`
banks-of-the-ohio: oth >oth- ; dont>don't
frankie-and-johnny: Franlie>Frankie; whold>whole
hes-got-the-whole-world-in-his-hands: hands,- He's>hands, He's
let-us-break-bread-together: ge ther>geth- er; kness>knees; ris sing>ris- ing; mer cy>mer- cy; drinkthe>drink the; to geth er>to- geth- er
loch-lomond: Oh1>Oh!
molly-malone: whheeled>wheeled
red-river-valley: valley- they>valley they
santa-lucia: ne'eer>ne'er; summmer>summer; San- ta- Lu>San- ta Lu; beast>breast
shady-grove: litttle>little; bloomin >blooming 
shenandoah: Shen- an doah>Shen- an- doah; Mis sour>Mis- sour
sometimes-i-feel-like-a-motherless-child: ea- gle,in>ea- gle_in; eag- le.in>ea- gle_in; Som- times>Some- times
the-wild-colonial-boy: There- was>There was; was- his>was his; place- called>place called
there-is-a-tavern-in-the-town: laugh ter>laugh- ter
we-wish-you-a-merry-christmas: where- ev>wher- ev
were-you-there-when-they-crucified-my-lord: gl ry>glo- ry; glo ry>glo- ry; trem ble>trem- ble; ci fied>ci- fied; caus es>caus- es
wexford-carol: Chtristmas>Christmas
up-on-the-housetop: house- to click>house- top click
angels-from-the-realms-of-glory: Mes si>Mes- si; wor ship>wor- ship
it-came-upon-the-midnight-clear: ious>rious; still- nes >still- ness 
joy-to-the-world: natrue>nature
we-three-kings: sitll>still; glo rious>glo- rious; o ver>o- ver; per fect>per- fect; pro ceed>pro- ceed; ri fice>ri- fice; Sac ri>Sac- ri; tra vers>trav- ers; won der>won- der; yon der>yon- der; bit ter>bit- ter; ga ther>gath- er; wor ship>wor- ship; ev er>ev- er; ceas ing>ceas- ing; foun tain>foun- tain; moun tain>moun- tain; fol low>fol- low; sor row>sor- row; rai sing>rais- ing; prais ing>prais- ing; i ent>i- ent
o-come-all-ye-faithful: tri tri->. tri-
o-little-town-of-bethlehem: shin- eth>shin- eth
bring-a-torch-jeanette-isabella: gran- moth>grand- moth
good-king-wenceslas: Ag nes>Ag- nes; foun tain>foun- tain
what-a-friend-we-have-in-jesus: privi- legeto>privi- lege_to; ev' ry>ev'- ry
sweet-hour-of-prayer: temp ters>temp- ter's
lifes-railway-to-heaven: moun tian>moun- tain; suc cess>suc- cess; cess ful>cess- ful; fal ter>fal- ter; throt tle>throt- tle; bles sed>bless- ed; sav ior>sav- ior; blis sful>bliss- ful; Je sus>Je- sus; tres sle>tres- tle; tres tle>tres- tle; cros sing>cross- ing; jor dan>Jor- dan; swel ling>swell- ing; un ion>un- ion; dep ot>dep- ot; Fath er>Fath- er; joy ous>joy- ous; plaud it>plaud- it; wea ry>wea- ry; pil grim>pil- grim; wel come>wel- come; light ening>light- ning; ob struct>ob- struct; struct ions>struc- tions; struc tions>struc- tions; con duc>con- duc; duc tor>duc- tor; nev er>nev- er; ne ver>nev- er; ev er>ev- er; tri al>tri- al; crad le>cra- dle; tun nels>tun- nels; en gineer>en- gineer; mind ful>mind- ful
in-the-garden: e ver>ev- er; fal ling>fall- ing; o ther>oth- er; ros es>ros- es
the-holy-city: inthe>in the; Je ru- >Je- ru- ; more!- Ho>more! Ho; THe>The; no- one>no one
whispering-hope: sau- son>sua- sion; Mak ing>Mak- ing; sor row>sor- row; wel come>wel- come
jerusalem: builded- here>builded here; Englands>England's
danny-boy: sha dow>sha- dow; mea dow>mea- dow
annie-laurie: Max- wellton>Max- welton
the-ash-grove: siv- ly>sive- ly
beautiful-dreamer: runde>rude
hard-times-come-again-no-more: ma ny>ma- ny; manyny>many; theres>there's; sor orw>sor- row; have- lingered>have lingered
jeanie-with-the-light-brown-hair: mel;>mel
camptown-races: tace- tracks>race tracks; camp- town- la>camp- town la; goin >goin' 
little-brown-jug: dont>don't; tis>'tis
home-sweet-home: theres>there's; ha- low>hal- low
when-you-and-i-were-young-maggie: gie- since>gie since
battle-hymn-of-the-republic: sdeen>seen; fateful- lightning>fateful lightning; Glo ry>Glo- ry; lu jah>lu- jah
the-battle-cry-of-freedom: battle- cry>battle cry
daisy-bell: Dai sy>Dai- sy
when-you-were-sweet-sixteen: firt>first
my-wild-irish-rose: the's>there's
a-bird-in-a-gilded-cage: fash- ione's>fash- ion's
ida-sweet-as-apple-cider: ci der>ci- der; whis- er>whis- per
school-days: Darl ing>Darl- ing; ing- to do>ing to do
by-the-light-of-the-silvery-moon: cud dling>cud- dling
im-falling-in-love-with-someone: girl- I'm>girl I'm
let-me-call-you-sweetheart: swet- heart>sweet- heart
because: abd hole>and hold
yankee-doodle-boy: Goo- ding>Good- ing; dy;- Mind>dy, Mind; dy.And>dy, And; ved- Yankee>ved Yankee
give-my-regards-to-broadway: ing- to min>ing to min
over-there: verwe're>ver, we're; evry>ev'ry
daddy-wouldnt-buy-me-a-bow-wow: cause- Daddy>cause Daddy
row-row-row: girl ies>girl- ies
who-were-you-with-last-night: tht >the ; wasnt>wasn't; mis sus>mis- sus
hello-hello-whos-your-lady-friend: isnt>isn't; dont>don't; whos>who's
ballin-the-jack: tthe>the
you-made-me-love-you: didnt>didn't
when-you-wore-a-tulip-and-i-wore-a-big-red-rose: no- one>no one; yell- ow- tu>yell- ow tu
they-didnt-believe-me: certn'ly>cert'nly
pack-up-your-troubles: thats>that's; trou bles>trou- bles
memories: wold- wood>wild- wood
she-wore-a-yellow-ribbon: way"- She>way" She
till-we-meet-again: O ver>O- ver; Wedd ing>Wed- ding
look-for-the-silver-lining: mem- berr>mem- ber
aint-we-got-fun: Ev- ry>Ev- 'ry
second-hand-rose: wera- ing>wear- ing; Av- en- I'm>Av- 'nue I'm; me*their>me their; she*nudged>she nudged; their's>there's
carolina-in-the-morning: Noone>No one
nobody-knows-you-when-youre-down-and-out: din't>didn't
somebody-loves-me: som- bod>some- bod
deep-in-my-heart-dear: dew- Our>dew, Our
i-wonder-where-my-baby-is-tonight: won- er >won- der 
moonlight-and-roses: mem- ries>mem- 'ries
charmaine: won der>won- der
if-i-could-be-with-you: would- 'nt>would- n't; satis fied>satis- fied; ton- night>to- night
trouble-in-mind: somday>someday
my-blue-heaven: siml- ing>smil- ing
at-sundown: roes- bud>rose- bud; I.m>I'm
chloe: gotto>got to; out=- stret- ched>out- stretch- ed
love-me-or-leave-me: depend ent>depend- ent
makin-whoopee: sun-ny>sunny; ner- he>ner- vous,_he; whoop ee>whoop- ee; bi-tious>bitious; washing- dish>washing dish
ill-get-by: do'- in'>do- in'; I''ll>I'll
little-white-lies: ap pears>ap- pears
`.trim().split('\n').map(l=>{const i=l.indexOf(':'); return [l.slice(0,i),l.slice(i+2).split(/;(?= \S)/).map(q=>q.replace(/^ /,'').split('>'))]}));
const betul=(id,bar)=>(SALAH[id]??[]).reduce((b,[a,z])=>{ // a missing hyphen may sit across other beats: let the dots and the bar lines be
  const A=a.trim().split(' '),Z=z.trim().split(' '), aman=w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), re=new RegExp((/^\S/.test(a)&&!/^['\w]*[a-z]/.test(a)?'':'(?<![A-Za-z\'])')+A.map((w,i)=>`${aman(w)}`).join('((?:[ _]|\\|[^:]*:)(?:\\.(?:[ ]|\\|[^:]*:))*)')+(a.endsWith(' ')?'(?![A-Za-z\'-])':''),'g'); let n=0; const o=b.replace(re,(m,...s)=>{n++; if(A.length===Z.length)return Z.map((w,i)=>w+(i<Z.length-1?s[i]:'')).join(''); return Z.length>A.length?Z.join('_'):Z.join(' ')}); if(!n)console.log('tidak ketemu:',id,a); return o },bar);

const cari=(d,o={})=>{ for(const f of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,f.name); if(f.isDirectory())cari(p,o); else if(f.name.endsWith('.mxl'))o[path.basename(d).normalize()]??=p } return o };
const F=cari(path.join(akar,'dataset')), out=[], lapor=[];
for(const [f,by,judul] of DAFTAR){ const p=F[f.normalize()]; if(!p){lapor.push('TIDAK ADA '+f); continue} const title=judul||f.replaceAll('_',' ').replace(/ \(.*\)$/,''); try{ const b=fs.readFileSync(p),s=dariXml(await unzipXml(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))), {geser,aneh,...r}=s, id=title.normalize('NFD').replace(/\p{M}|['’ʻ]/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); r.bar=betul(id,r.bar); const u=urai({...r,title}), kata=u.bars.flatMap(b=>b.kata).filter(Boolean).length/u.total; lapor.push([tingkat(u),aneh?'ANEH'+aneh:'',id,u.birama,u.bpm,u.bars.length+' birama',kata.toFixed(2),u.pakai.join(' ')].join(' ')); if(process.env.LIHAT)console.log(id,'\n'+r.bar); out.push({...r,id,title,by,t:tingkat(u)}) }catch(e){lapor.push('GAGAL '+f+': '+e.message)} }
console.log(lapor.join('\n')); const kunci=['id','title','by','birama','bpm','pola','t','bar','mel']; fs.writeFileSync(new URL('../../public/gitar/lagu.json',import.meta.url),'[\n'+out.map(s=>JSON.stringify(Object.fromEntries(kunci.filter(k=>s[k]!==undefined).map(k=>[k,s[k]])))).join(',\n')+'\n]\n'); console.log(out.length,'lagu', [0,1,2].map(t=>out.filter(s=>s.t===t).length));
