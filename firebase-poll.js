
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";

import {
    getAuth,
    signInAnonymously,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";

import {
    getFirestore,
    collection,
    doc,
    getDoc,
    setDoc,
    serverTimestamp,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";


// ==============================
// CONFIGURATION FIREBASE
// ==============================

const firebaseConfig = {
    apiKey: "AIzaSyBvNe_ZXN6ZW4qYfMeydxH5gAlVMQ-ljzM",
    authDomain: "yasminr-b6f9f.firebaseapp.com",
    projectId: "yasminr-b6f9f",
    storageBucket: "yasminr-b6f9f.firebasestorage.app",
    messagingSenderId: "462427536184",
    appId: "1:462427536184:web:44804a71fbe54e02471fcd",
    measurementId: "G-3KPDJ3E15J"
};


// ==============================
// INITIALISATION
// ==============================

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const votesCollection = collection(db, "yasminenotes");

let utilisateur = null;
let dejaVote = false;


// ==============================
// ELEMENTS DU SONDAGE
// ==============================

const boutons = document.querySelectorAll(".bouton-vote");
const resultats = document.getElementById("resultats");
const messageVote = document.getElementById("message-vote");


// Ajouter la ligne "Je ne sais pas encore"
// dans les résultats si elle n'existe pas déjà.

const totalVotes = document.getElementById("total-votes");

const ligneIndecis = document.createElement("div");

ligneIndecis.innerHTML = `
    <div class="resultat-ligne">
        <span>JE NE SAIS PAS ENCORE</span>
        <span id="pourcentage-indecis">0%</span>
    </div>

    <div class="barre">
        <div
            class="barre-remplie"
            id="barre-indecis"
            style="background:#f4c430; width:0%">
        </div>
    </div>
`;

if (totalVotes) {
    totalVotes.parentElement.before(ligneIndecis);
}


// ==============================
// AFFICHAGE DES RESULTATS
// ==============================

function afficherResultats(votes) {

    const total = votes.oui + votes.indecis + votes.non;

    let pourcentageOui = 0;
    let pourcentageIndecis = 0;
    let pourcentageNon = 0;

    if (total > 0) {
        pourcentageOui = Math.round((votes.oui / total) * 100);
        pourcentageIndecis = Math.round((votes.indecis / total) * 100);
        pourcentageNon = Math.round((votes.non / total) * 100);
    }

    document.getElementById("pourcentage-oui").textContent =
        pourcentageOui + "%";

    document.getElementById("pourcentage-non").textContent =
        pourcentageNon + "%";

    document.getElementById("pourcentage-indecis").textContent =
        pourcentageIndecis + "%";

    document.getElementById("barre-oui").style.width =
        pourcentageOui + "%";

    document.getElementById("barre-non").style.width =
        pourcentageNon + "%";

    document.getElementById("barre-indecis").style.width =
        pourcentageIndecis + "%";

    totalVotes.textContent = total;

    resultats.style.display = "block";
}


// ==============================
// RECUPERATION DES VOTES EN DIRECT
// ==============================

onSnapshot(votesCollection, (snapshot) => {

    const votes = {
        oui: 0,
        indecis: 0,
        non: 0
    };

    snapshot.forEach((document) => {

        const choix = document.data().choice;

        if (choix === "oui") {
            votes.oui++;
        }

        if (choix === "indecis") {
            votes.indecis++;
        }

        if (choix === "non") {
            votes.non++;
        }

    });

    afficherResultats(votes);

}, (error) => {

    console.error("Erreur de lecture des votes :", error);

    messageVote.textContent =
        "Impossible de charger les résultats pour le moment.";

});


// ==============================
// CONNEXION ANONYME
// ==============================

signInAnonymously(auth).catch((error) => {

    console.error("Erreur de connexion :", error);

    messageVote.textContent =
        "Connexion impossible. Réessaie plus tard.";

});


// ==============================
// VERIFIER SI LA PERSONNE A DEJA VOTE
// ==============================

onAuthStateChanged(auth, async (user) => {

    if (!user) {
        return;
    }

    utilisateur = user;

    const votePersonnel = doc(
        db,
        "yasminenotes",
        utilisateur.uid
    );

    try {

        const documentVote = await getDoc(votePersonnel);

        if (documentVote.exists()) {

            dejaVote = true;

            boutons.forEach((bouton) => {
                bouton.disabled = true;
                bouton.style.opacity = "0.6";
                bouton.style.cursor = "not-allowed";
            });

            messageVote.textContent =
                "Tu as déjà voté ! Merci pour ta participation 💜";

        }

    } catch (error) {

        console.error("Erreur de vérification :", error);

    }

});


// ==============================
// ENREGISTRER UN VOTE
// ==============================

async function voter(choix) {

    if (!["oui", "indecis", "non"].includes(choix)) {
        return;
    }

    if (!utilisateur) {

        messageVote.textContent =
            "Connexion en cours... Réessaie dans un instant.";

        return;
    }

    if (dejaVote) {

        messageVote.textContent =
            "Tu as déjà voté ! Merci 💜";

        return;
    }

    const votePersonnel = doc(
        db,
        "yasminenotes",
        utilisateur.uid
    );

    try {

        await setDoc(votePersonnel, {
            choice: choix,
            createdAt: serverTimestamp()
        });

        dejaVote = true;

        boutons.forEach((bouton) => {
            bouton.disabled = true;
            bouton.style.opacity = "0.6";
            bouton.style.cursor = "not-allowed";
        });

        messageVote.textContent =
            "Merci pour ton vote ! 💜";

    } catch (error) {

        console.error("Erreur lors du vote :", error);

        messageVote.textContent =
            "Ton vote n'a pas pu être enregistré. Vérifie ta connexion.";

    }

}


// Permet aux boutons HTML onclick="voter(...)"
// d'utiliser cette fonction.

window.voter = voter;
