// let num = 4.6;

// console.log("round=>", Math.round(num));
// console.log("floor=>", Math.floor(num));
// console.log("ceil=>", Math.ceil(num));

// let random = Math.random();

// console.log("otp=>",Math.floor(random * 10000) );
// console.log("dice=>",Math.ceil(random * 6) );

let tossWinner;

if (Math.random() < 0.5) {
  tossWinner = "A";
} else {
  tossWinner = "B";
}

alert("Team " + tossWinner + " won the toss!");

let teamAScore = document.getElementById("teamAScore");
let currentNumberA = document.getElementById("currentNumberA");
let teamABtn = document.getElementById("teamABtn");
let teamATurns = document.getElementById("teamATurns");
let teamBTurns = document.getElementById("teamBTurns");
let teamBScore = document.getElementById("teamBScore");
let currentNumberB = document.getElementById("currentNumberB");
let teamBBtn = document.getElementById("teamBBtn");
let resultAnnouncement = document.getElementById("resultAnnouncement");

let diceRollNum = () => {
  let random = Math.random();
  let num = Math.ceil(random * 6);
  return num;
};

let turnOf = tossWinner;
let turnNum = 5;
let currentTurn = 0;

// Toss winner starts first
if (tossWinner === "A") {
  teamABtn.disabled = false;
  teamBBtn.disabled = true;
} else {
  teamABtn.disabled = true;
  teamBBtn.disabled = false;
}

let rollDice = () => {
  if (turnOf === "A") {

    let num = diceRollNum();

    currentNumberA.innerHTML = num;
    teamAScore.innerHTML = +teamAScore.innerHTML + num;
    teamATurns.innerHTML = +teamATurns.innerHTML + 1;

    // Turn change
    teamABtn.disabled = true;
    teamBBtn.disabled = false;

    turnOf = "B";

  } else {

    let num = diceRollNum();

    currentNumberB.innerHTML = num;
    teamBScore.innerHTML = +teamBScore.innerHTML + num;
    teamBTurns.innerHTML = +teamBTurns.innerHTML + 1;

    currentTurn++;

    // Turn change
    teamABtn.disabled = false;
    teamBBtn.disabled = true;

    turnOf = "A";

    if (currentTurn >= turnNum) {

      teamABtn.disabled = true;
      teamBBtn.disabled = true;

      if (+teamAScore.innerHTML > +teamBScore.innerHTML) {
        resultAnnouncement.innerHTML = "Team A Wins!";
      } else if (+teamBScore.innerHTML > +teamAScore.innerHTML) {
        resultAnnouncement.innerHTML = "Team B Wins!";
      } else {
        resultAnnouncement.innerHTML = "Match Draw!";
      }

    }
  }
};

teamABtn.addEventListener("click", rollDice);
teamBBtn.addEventListener("click", rollDice);