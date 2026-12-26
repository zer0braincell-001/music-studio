import sys; sys.path.insert(0,'/tmp/ly'); from rakit import *
V='Antonio Vivaldi'; JB='Johann Sebastian Bach'; B='Ludwig van Beethoven'; H='Joseph Haydn'; M='W. A. Mozart'; D='Antonín Dvořák'; R='Oskar Rieding'
# id, title, composer, source, movement, quarter notes a minute, options
L=[('semi-1','Spring, bagian 1',V,'spring',0,100),('semi-2','Spring, bagian 2',V,'spring',1,46),('semi-3','Spring, bagian 3',V,'spring',2,114),
('panas-1','Summer, bagian 1',V,'summer',0,42),('panas-2','Summer, bagian 2',V,'summer',1,40),('panas-3','Summer, bagian 3 (Presto)',V,'summer',2,144),
('gugur-1','Autumn, bagian 1',V,'autumn',0,104),('gugur-2','Autumn, bagian 2',V,'autumn',1,52),('gugur-3','Autumn, bagian 3',V,'autumn',2,78),
('dingin-1','Winter, bagian 1',V,'winter',0,72),('dingin-2','Winter, bagian 2 (Largo)',V,'winter',1,40),('dingin-3','Winter, bagian 3',V,'winter',2,76),
('kanon-penuh','Canon in D, biola 1','Johann Pachelbel','kanon',0,56),('air','Air on the G String',JB,'air',0,34),
('rieding-1','Concerto in B minor Op. 35, bagian 1',R,'rieding',0,108),('rieding-2','Concerto in B minor Op. 35, bagian 2',R,'rieding',1,66),('rieding-3','Concerto in B minor Op. 35, bagian 3',R,'rieding',2,100),
('romance-f','Romance in F Op. 50',B,'rom50',0,48,'Violino principale.'),('romance-g','Romance in G Op. 40',B,'rom40',0,54,'Violino principale.'),
('ave-maria','Ave Maria','Bach dan Gounod','avemaria',0,64,'violin'),('gavotte-martini','Gavotte','Giovanni Battista Martini','gavmart',0,112,'Violin'),
('ganda-1','Concerto for Two Violins, bagian 1',JB,'d1043',0,90),('ganda-2','Concerto for Two Violins, bagian 2',JB,'d1043',1,46),('ganda-3','Concerto for Two Violins, bagian 3',JB,'d1043',2,104),
('bach-e-1','Violin Concerto in E, bagian 1',JB,'e1042',0,94),('bach-e-3','Violin Concerto in E, bagian 3',JB,'e1042',2,88),
('soldier',"Soldier's Joy",'Lagu rakyat','soldier',0,168),('red-apple','Red Apple Rag','Lagu rakyat','rag',0,168),('halling','Halling','Lagu rakyat Norwegia','halling',0,92,'violin'),('greensleeves','Greensleeves to a Ground','Lagu rakyat Inggris','dgreen',0,96,'Violin'),
('canzonetta','Violin Concerto, Canzonetta','Pyotr Tchaikovsky','tch',1,60),
('presto','Sonata No. 1, Presto',JB,'presto',0,104),('gavotte-rondeau','Partita No. 3, Gavotte en Rondeau',JB,'gavotte',0,132),('preludio','Partita No. 3, Preludio',JB,'preludio',0,112),('menuet-partita','Partita No. 3, Menuet',JB,'menuet6',0,112),('bourree-partita','Partita No. 3, Bourrée',JB,'bourree6',0,152),('gigue-partita','Partita No. 3, Gigue',JB,'gigue6',0,96),
('allemande','Partita No. 2, Allemande',JB,'allemande',0,60),('sarabande','Partita No. 2, Sarabande',JB,'sarabande',0,46),('giga','Partita No. 2, Gigue',JB,'gigue4',0,100),('chaconne','Partita No. 2, Chaconne',JB,'chaconne',0,56),
('romantis-1','Romantic Pieces No. 1',D,'dvo4',0,60),('romantis-3','Romantic Pieces No. 3',D,'dvo4',2,84),('romantis-4','Romantic Pieces No. 4',D,'dvo4',3,36),
('laub','Romanze Op. 7','Ferdinand Laub','laub',0,63),('corelli-pastorale','Christmas Concerto, Pastorale','Arcangelo Corelli','corelli',5,96),
('nacht-1','Eine kleine Nachtmusik, bagian 1',M,'nacht',0,132),('nacht-2','Eine kleine Nachtmusik, Romanze',M,'nacht',1,66),('nacht-3','Eine kleine Nachtmusik, Menuetto',M,'nacht',2,126),
('anitra',"Anitra's Dance",'Edvard Grieg','anitra',0,160),('ase',"Åse's Death",'Edvard Grieg','ase',0,44),
('sitt-1','Etude Op. 32 No. 1','Hans Sitt','sitt',0,96),('sitt-2','Etude Op. 32 No. 2','Hans Sitt','sitt',1,96),('sitt-3','Etude Op. 32 No. 3','Hans Sitt','sitt',2,96),('sitt-5','Etude Op. 32 No. 5','Hans Sitt','sitt',4,88)]
# where the score changes its tempo, in quarter notes from the start of the movement
T={'panas-1':[(45,112),(129,42),(186,84),(225,42),(283.5,84)],'panas-2':[x for a,z in ((10,16),(30,36),(60,66),(76,82)) for x in ((a,138),(z,40))],'gugur-1':[(354,60),(420,112)],'dingin-3':[(150,48),(178.5,88)]}
X=[('emperor','Emperor Quartet, tema',H,'sq20428156',128,148,66),('emperor-menuet','Emperor Quartet, Menuetto',H,'sq20428156',237,294,132),('lark','Lark Quartet, bagian 1',H,'sq7284122',0,178,132),('lark-adagio','Lark Quartet, Adagio',H,'sq7284122',179,262,60),
('andante-cantabile','Andante cantabile','Pyotr Tchaikovsky','sq11738245',183,366,66),('notturno','Notturno','Alexander Borodin','sq10675759',603,782,60),('american-lento','American Quartet, Lento',D,'sq8885439',178,274,56*1.5/1.5),('american-finale','American Quartet, Finale',D,'sq8885439',471,852,152)]
for l in L:
    id,t,by,k,no,bpm=l[:6]; staf=l[6] if len(l)>6 else None; S=rakit(*dari_ly(k,no,staf),bpm,T.get(id)); ed,lic=lisensi(k); S=dict(title=t,by=by,ed=ed,lic=lic,src='Mutopia Project',**S); json.dump(S,open(OUT+id+'.json','w'),ensure_ascii=False,separators=(',',':')); m=S['n'][::4]; q=S['n'][-3]; print(f"{id:18}{len(m):5} not {min(m)}-{max(m)} >95:{sum(x>95 for x in m)} slur {max(S['n'][3::4])} {q/bpm:.1f} mnt ts{S['ts'][:3]} key{S['key'][:2]} {lic}|{ed}")
for id,t,by,k,a,b,bpm in X:
    S=rakit(*dari_xml(k,a,b),bpm); S=dict(title=t,by=by,ed='',lic='CC0',src='OpenScore String Quartets',**S); json.dump(S,open(OUT+id+'.json','w'),ensure_ascii=False,separators=(',',':')); m=S['n'][::4]; print(f"{id:18}{len(m):5} not {min(m)}-{max(m)} >95:{sum(x>95 for x in m)} slur {max(S['n'][3::4])} {S['n'][-3]/bpm:.1f} mnt ts{S['ts'][:3]} key{S['key'][:2]}")
