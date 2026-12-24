import sys, json
sys.path.insert(0,__import__('os').path.dirname(__file__))
from formats import build
R=__import__('os').path.join(__import__('os').path.dirname(__file__),'..','episodes')+'/'
def ins(id,scene):  # reuse the existing (sourced) phone inserts
  e=json.load(open(R+id+'/episode.json'))
  return [s for s in e['scenes'] if s['id']==scene][0].get('insert')
eps=[]
# 24 déc — QUIZ au supermarché
i='ep007-faux-site-noel'
eps.append(dict(id=i,format='quiz',set='shop',name='Jules',cast={"hero":"jules","villain":"hood"},
 style={"mood":"day","ramp":"classic","ink":1.25,"theme":"red"},
 hook="Une console à moins soixante-dix pour cent : vrai ou arnaque ?",quizQ="-70 % SUR LA CONSOLE ?",
 pov="tu cherches LE cadeau de Noël",
 pres="Au rayon jouets, Jules compare les prix sur son téléphone. Une pub affiche la console à moins soixante-dix pour cent, plus que trois en stock !",
 ins1=ins(i,'2-presentation'),
 villain="Un faux magasin, des prix trop beaux… et les cartes bancaires tombent toutes seules !",
 trap="Le site encaisse, mais le colis n'arrivera jamais. Et ta carte peut être réutilisée.",ins2=ins(i,'3-piege'),
 danger="Arnaque ! Un prix trop beau, un compte à rebours, pas de mentions légales et des avis trop parfaits : c'est un faux site.",
 protect="Le bon réflexe : vérifie les mentions légales, cherche le nom du site avec le mot arnaque, et paye par un moyen sécurisé.",
 tips=["Je lis les mentions légales","Je cherche « nom du site + arnaque »","Je me méfie des prix fous"],
 end="Une promo trop belle, c'est souvent un piège."))
# 25 déc — REWIND au parc
i='ep008-faux-acheteur-annonce'
eps.append(dict(id=i,format='rewind',set='park',name='Léo',cast={"hero":"leo","villain":"casquette"},
 style={"mood":"sunset","ramp":"soft","ink":1.0,"theme":"orange"},
 hook="Tu vends un objet en ligne ? Ce faux acheteur veut ta carte !",hookTag="FAUX ACHETEUR !",
 pres="Léo vend son vélo sur un site d'annonces. Un acheteur répond tout de suite, avec un lien pour recevoir l'argent.",
 heroBad="Trop bien, je clique et je mets ma carte !",ins1=ins(i,'2-presentation'),
 villain="Merci Léo ! Ta carte et le code reçu par SMS… c'est moi qui encaisse !",ins2=ins(i,'3-piege'),
 danger="Stop ! On rembobine. Un acheteur pressé, un lien hors de la messagerie du site, et une demande de carte : c'est l'escroc.",
 warn="NE CLIQUE PAS",
 heroGood="Non merci : je reste sur l'appli du site, et je ne donne aucun code.",
 protect="Le bon réflexe : ne clique jamais sur un lien envoyé par un acheteur. Pour recevoir de l'argent, on ne te demande pas ta carte.",
 safeLabel="Je reste sur l'appli",safeUrl="appli officielle du site",
 tips=["Je reste sur l'appli","Je ne clique pas sur son lien","Je ne donne aucun code"],
 end="Pour recevoir de l'argent, tu n'as jamais besoin de ta carte."))
# 26 déc — DIALOGUE en terrasse, le Filou est à la table d'à côté
i='ep009-faux-vote-whatsapp'
eps.append(dict(id=i,format='dialogue',set='cafe',name='Lina',cast={"hero":"lina","villain":"costume"},
 style={"mood":"day","ramp":"punchy","ink":1.05,"theme":"green"},vworld=[1.9,-0.2],
 hook="Un ami te demande de voter pour sa nièce ? Piège !",hookTag="FAUX VOTE !",pov="ton pote t'écrit en plein café",
 heroRead="Oh, Thomas veut que je vote pour sa nièce au concours de danse !",
 pres="Lina clique. Le site lui demande son numéro, puis le code reçu par SMS.",ins1=ins(i,'2-presentation'),
 villain="Allez, entre le code à six chiffres… et ton compte WhatsApp est à moi !",
 trap="Ce code ne sert pas à voter : il relie le téléphone de l'escroc à ton compte WhatsApp.",ins2=ins(i,'3-piege'),
 heroDoubt="Attends… pourquoi un vote aurait besoin de mon code ?",
 danger="Bien vu ! Le message vient du compte piraté de son ami. Avec le code, l'escroc lit ses conversations et piège ses contacts.",
 warn="NE DONNE PAS LE CODE",
 heroGood="Je ne donne rien, et j'appelle Thomas pour vérifier.",
 protect="Le bon réflexe : ne donne jamais un code reçu par SMS, et contrôle les appareils connectés dans WhatsApp.",
 tips=["Je ne donne aucun code","J'appelle mon ami","Je vérifie les appareils connectés"],
 end="Un vote qui demande un code, c'est un vol de compte."))
# 27 déc — 3 SIGNES sur le quai de gare, le Filou est sur le quai
i='ep010-taches-remunerees'
eps.append(dict(id=i,format='signs',set='station',name='Inès',cast={"hero":"ines","villain":"livreur"},
 style={"mood":"overcast","ramp":"soft","ink":1.15,"theme":"violet"},vworld=[2.1,0.1],
 hook="Payé pour liker des vidéos ? Trois signes d'arnaque !",hookTag="FAUX JOB !",
 pres="Sur le quai, Inès reçoit un message : cinquante euros par jour juste pour liker des vidéos. Elle n'a jamais postulé.",ins1=ins(i,'2-presentation'),
 villain="Bravo, tu as gagné tes premiers euros ! Pour débloquer la suite, dépose d'abord cent euros.",
 trap="Les premiers gains servent d'appât. Ensuite, il faut payer pour être payé… et l'argent ne revient jamais.",ins2=ins(i,'3-piege'),
 danger="Signe un : une offre que tu n'as jamais demandée. Signe deux : un salaire trop facile. Signe trois : on te réclame de l'argent.",
 signs=["Offre jamais demandée","Salaire trop facile","On te demande de payer"],
 protect="Le bon réflexe : ne verse jamais d'argent pour travailler, coupe le contact avec le faux recruteur, et signale le message.",
 tips=["Je ne paye jamais pour travailler","Je coupe le contact","Je signale le message"],
 end="Si on te demande de payer pour être payé, c'est une arnaque."))
# 28 déc — QUIZ dans la rue, de nuit
i='ep011-faux-placement-celebrite'
eps.append(dict(id=i,format='quiz',set='street',name='Paul',cast={"hero":"paul","villain":"hood"},
 style={"mood":"night","ramp":"punchy","ink":1.1,"theme":"blue"},lairCam='lair2',
 hook="Une star te conseille un placement miracle : vrai ou arnaque ?",quizQ="UNE STAR TE CONSEILLE ?",
 pov="une pub avec une célébrité",
 pres="En rentrant le soir, Paul voit une pub : une célébrité explique qu'elle a doublé son argent en un mois grâce à une plateforme.",
 ins1=ins(i,'2-presentation'),
 villain="La vidéo est truquée par intelligence artificielle. Et maintenant, verse ton premier dépôt !",
 trap="La célébrité n'a jamais dit ça. La plateforme encaisse ton argent et affiche de faux gains.",ins2=ins(i,'3-piege'),
 danger="Arnaque ! Une célébrité dans une pub n'est jamais une garantie. Et un placement sans risque qui rapporte beaucoup, ça n'existe pas.",
 protect="Le bon réflexe : vérifie la plateforme sur les listes de l'AMF avant d'investir, et ne verse rien dans l'urgence.",
 tips=["Je vérifie sur le site de l'AMF","Une star n'est pas une garantie","Je ne verse rien dans l'urgence"],
 end="Le placement miracle n'existe pas."))
# 29 déc — REWIND en terrasse au coucher du soleil
i='ep012-fausse-carte-vitale'
eps.append(dict(id=i,format='rewind',set='cafe',name='Mamie',cast={"hero":"mamie","villain":"casquette"},
 style={"mood":"sunset","ramp":"classic","ink":0.95,"theme":"teal"},lairCam='lair2',
 hook="Ta carte Vitale va expirer ? C'est faux !",hookTag="FAUX AMELI !",
 pres="En terrasse, Mamie reçoit un SMS : votre carte Vitale expire, commandez la nouvelle, frais d'envoi un euro quatre-vingt-dix.",
 heroBad="Oh là là, vite, je commande la nouvelle !",ins1=ins(i,'2-presentation'),
 villain="Son identité, sa carte bancaire… merci Mamie, c'est parfait !",ins2=ins(i,'3-piege'),
 danger="Stop ! On rembobine. La carte Vitale n'a pas de date d'expiration. Et l'Assurance Maladie ne te fait pas payer par un lien dans un SMS.",
 warn="FAUX SMS",
 heroGood="Ma carte Vitale n'expire pas : je supprime ce message !",
 protect="Le bon réflexe : ne clique pas, et vérifie toujours sur ton compte ameli en tapant toi-même l'adresse.",
 safeLabel="Mon compte ameli",safeUrl="ameli.fr (tapé moi-même)",
 tips=["Je ne clique pas","La carte Vitale n'expire pas","Je vérifie sur mon compte ameli"],
 end="Une carte Vitale qui expire par SMS, c'est un piège."))
if __name__=='__main__' and '--run' in sys.argv:
  for c in eps: build(c)
