class CardMatchUp {
  defendingCard:Card;
  attackingCard:Card;
}

class GameRunner {
    currentPlayer: Player
    players: Array<Player>
    GAME_PHASES: Array<string> =  [
      "pregame",
      "draw",
      "play card",
      "choose attackers",
      "choose defenders",
      "fight",
      "final play card",
      "throw away card",
      "change players",
      "Game Over"
    ]
    gamePhase = "pregame"

    winner: Player

    private lastEarnedStreetCred: number = 0
    private selectedCard: Card
    private attackers: Array<Card> = []
    private defenders: Array<CardMatchUp> = []
    private lastSelectedDefender: Card 

    nextButton: any
    playAgainButton: any

    constructor() {
        this.players = [
            new Player(1),
            new Player(2)
        ]
        this.currentPlayer = this.players[0]

        this.nextButton = createButton('Next')
        this.nextButton.position(windowWidth-100, windowHeight-150)
        this.nextButton.mousePressed(()=>{
          if(this.gamePhase == "throw away card" || this.gamePhase == "Game Over") return

          if(this.gamePhase != "draw")
            this.changePhase()

          this.processPhase()
        });

        this.playAgainButton = createButton('Play Again')
        this.playAgainButton.position(windowWidth/2 - 50, windowHeight/2 + 100)
        this.playAgainButton.mousePressed(() => {
            this.resetGame()
        })
        this.playAgainButton.hide()

        document.addEventListener('click', this.mousePressedHandler.bind(this))
        document.addEventListener('dblclick', this.doubleClickHandler.bind(this))
        console.log("Game constructed")
    }

    get otherPlayer() {
      if(this.currentPlayer == this.players[0]) {
        return this.players[1]
      } else {
        return this.players[0]
      }
    }

    changePhase() {  
      // Explicitly check if we are at the end of the turn cycle ("change players")
      if (this.gamePhase == "change players") {
          // Loop back to the "draw" phase
          this.gamePhase = "draw";
      } else if(this.GAME_PHASES.indexOf(this.gamePhase)+1 < this.GAME_PHASES.length) {
          // Normal phase progression
          this.gamePhase = this.GAME_PHASES[this.GAME_PHASES.indexOf(this.gamePhase)+1]
      } else {
          // Fallback, should not be reached if "change players" is handled
          this.gamePhase = this.GAME_PHASES[1]
      }
    }

    processPhase() {
      if(this.gamePhase == "draw") {
        this.currentPlayer.drawACard()
        this.attackers = []
        this.defenders = []
        this.lastEarnedStreetCred = this.currentPlayer.rollForStreetCred()
        this.changePhase()
      }
      
      if(this.gamePhase == "play card") {
        // Waiting for user to play any cards they can then move on
        if(this.currentPlayer.streetCred == 0)
          this.changePhase()
      }

      if(this.gamePhase == "choose attackers") {
        // Waiting for user to choose attackers
      }
      
      if(this.gamePhase == "choose defenders") {
        if(this.attackers.length <= 0)
          this.changePhase()
      }
      
      if(this.gamePhase == "fight") {
        this.fight()
      }
      
      if(this.gamePhase == "final play card") {
        if(this.currentPlayer.streetCred == 0)
          this.changePhase()
      }
      
      if(this.gamePhase == "throw away card") {
        if(this.currentPlayer.hand.length < 8)
          this.changePhase()
      } 
      
      if(this.gamePhase == "change players") {
        // Clear summoning sickness from current players cards
        this.currentPlayer.board.forEach(card => card.summoningSickness = false)
        
        // switch to other player active
        this.currentPlayer = this.otherPlayer;

        // for the new active player untap all their cards
        this.currentPlayer.board.forEach(card => card.tapped = false)
        this.changePhase()
      }
      console.log(this.gamePhase)
    }

    startGame() {
        this.players.forEach(player => player.drawAHandOfCards())
        this.gamePhase = "draw"
    }

    handleSelectCard() {
      this.currentPlayer.hand.forEach(card => {
        if(card.checkMouseIsOver()) {
          this.selectedCard = card;
        }
      })
    }
    playCardToBoard() {
      if(this.gamePhase == "play card" || this.gamePhase == "final play card") {
        if(this.selectedCard && this.currentPlayer.hand.indexOf(this.selectedCard)!=-1 && this.selectedCard.canBePlayed(this.currentPlayer.board, this.currentPlayer)) {
          this.currentPlayer.board.push(this.selectedCard)
          this.selectedCard.summoningSickness = true
          this.currentPlayer.streetCred -= this.selectedCard.calculateCost()
          this.currentPlayer.hand.splice(this.currentPlayer.hand.indexOf(this.selectedCard), 1)
          this.selectedCard = null
        }
      }
    }

    playCardToGraveyard() {
      if(this.gamePhase == "throw away card" ) {
        if(this.selectedCard && this.currentPlayer.hand.indexOf(this.selectedCard)!=-1 ) {
          this.currentPlayer.graveYard.push(this.selectedCard)
          this.currentPlayer.hand.splice(this.currentPlayer.hand.indexOf(this.selectedCard), 1)
          this.selectedCard = null
          this.processPhase()
      
        }
      }
    }

    chooseAttackers() {
      if(this.currentPlayer.board.length > 0) {
        this.currentPlayer.board.forEach(card => {
          if(card.checkMouseIsOver() && this.attackers.indexOf(card) == -1 && card.canAttack()) {
            this.attackers.push(card)
            card.tapped = true
          }
        })
      } else {
        this.changePhase()
        this.processPhase()
      }
    }

    handleChooseDefenders() {
      if(this.attackers.length > 0 && this.otherPlayer.board.length > 0) {
        this.otherPlayer.board.forEach(card => {
          if(card.checkMouseIsOver() && this.defenders.filter(defenderMatch => defenderMatch.defendingCard == card).length == 0 && !card.tapped) {
            this.lastSelectedDefender = card
          }
        })

        this.attackers.forEach(card => {
          if(this.lastSelectedDefender && card.checkMouseIsOver()) {
            this.defenders.push({
              attackingCard: card,
              defendingCard: this.lastSelectedDefender
            })
          }
        })
        console.log(this.defenders)
      } else {
        this.changePhase()
        this.processPhase()
      }
    }
    doubleClickHandler() {
      if(this.gamePhase == "play card" || this.gamePhase == "final play card") {
        this.playCardToBoard()
       }
       if(this.gamePhase == "throw away card") {
        this.playCardToGraveyard()
       }

      
    }
    mousePressedHandler() {
      if(this.gamePhase == "play card" || this.gamePhase == "final play card" || this.gamePhase == "throw away card") {
        this.handleSelectCard()
      } else if(this.gamePhase == "choose attackers") {
        this.chooseAttackers()
      }else if(this.gamePhase == "choose defenders") {
        this.handleChooseDefenders()
      }
      
    }

    fight() {
      if(this.attackers.length > 0) {
        this.attackers.forEach(attackCard => {
          attackCard.blocked = false

          let blockers = this.defenders.filter(defendingPair => defendingPair.attackingCard == attackCard)
          if(blockers.length > 0) {
            blockers.forEach(blocker => {
              attackCard.blocked = true
              attackCard.defense -= blocker.defendingCard.attack
              blocker.defendingCard.defense -= attackCard.attack
  
              if(blocker.defendingCard.defense <= 0) {
                this.otherPlayer.board.splice(this.otherPlayer.board.indexOf(blocker.defendingCard), 1)
                this.otherPlayer.graveYard.push(blocker.defendingCard)
              }
  
              if(attackCard.defense <= 0) {
                this.currentPlayer.board.splice(this.currentPlayer.board.indexOf(attackCard), 1)
                this.currentPlayer.graveYard.push(attackCard)
              }
            })
          }
          if(attackCard.defense > 0 && !attackCard.blocked) {
            this.otherPlayer.life -= attackCard.attack
          }
        })

        if(this.otherPlayer.life <= 0) {
            this.gamePhase = "Game Over"
            this.winner = this.currentPlayer
            this.playAgainButton.show()
            this.nextButton.hide()
        } else if (this.currentPlayer.life <= 0) {
            this.gamePhase = "Game Over"
            this.winner = this.otherPlayer
            this.playAgainButton.show()
            this.nextButton.hide()
        }

        this.defenders = []
      } else {
        this.changePhase()
        this.processPhase()
      }
    }

    resetGame() {
        this.players = [
            new Player(1),
            new Player(2)
        ]
        this.currentPlayer = this.players[0]
        this.attackers = []
        this.defenders = []
        this.selectedCard = null
        this.lastSelectedDefender = null
        this.winner = null

        this.playAgainButton.hide()
        this.nextButton.show()

        this.startGame()
    }

    drawGameOver() {
        fill(0, 0, 0, 200)
        rect(0, 0, windowWidth, windowHeight)
        fill(255)
        textSize(50)
        textAlign(CENTER, CENTER)
        text("GAME OVER", windowWidth/2, windowHeight/2 - 50)
        text("Player " + this.winner.playerNumber + " Wins!", windowWidth/2, windowHeight/2 + 50)
        textAlign(LEFT, BASELINE)
    }

    // Graphics below here
    draw() {
        if(this.gamePhase != "pregame") {
          this.drawBoard()
          this.drawPlayersHand(this.players[0])
          this.drawPlayersHand(this.players[1], true)
          this.drawGameText()
          if(this.defenders) {
            this.drawDefenderLine()
          }
        }

        if (this.gamePhase == "Game Over") {
            this.drawGameOver()
        }
    }
    drawDefenderLine() {
      this.defenders.forEach(defenderMatch => {
        let {defendingCard, attackingCard} = defenderMatch;
        let {x, y} = defendingCard.getCenter()
        let {x: x2, y: y2} = attackingCard.getCenter()
        strokeWeight(3)
        stroke(255, 0, 0)
        line(x, y, x2, y2)
        strokeWeight(0)
      })
    }
    drawGameText() {
      fill(255)
      textSize(12)
      text("Player " + this.currentPlayer.playerNumber, windowWidth - 200, 30)
      text("Life: " + this.currentPlayer.life, windowWidth - 200, 50)
      text("Street Cred: " + this.currentPlayer.streetCred, windowWidth - 200, 70)
      text("Graveyard Size: " + this.currentPlayer.graveYard.length, windowWidth - 200, 90)
      text("New Street Cred Earned: " + this.lastEarnedStreetCred, windowWidth - 200, windowHeight-120)

      this.drawPhaseIndicator()
    }

    drawPhaseIndicator() {
        let phaseText = this.gamePhase.toUpperCase()
        textSize(40)
        let textWidthVal = textWidth(phaseText)

        fill(0, 0, 0, 200)
        rect(windowWidth/2 - textWidthVal/2 - 20, 30, textWidthVal + 40, 60, 10)

        fill(255, 255, 0)
        textAlign(CENTER, CENTER)
        text(phaseText, windowWidth/2, 60)
        textAlign(LEFT, BASELINE)
    }

    drawBoard() {
      this.drawPlayersBoard(this.players[0])
      this.drawPlayersBoard(this.players[1], true)
      this.drawGraveyard(this.players[0])
      this.drawGraveyard(this.players[1], true)
    }

    drawGraveyard(player:Player, drawOnTop: boolean = false) {
      if(player.graveYard.length > 0) {
        let topCard = player.graveYard[player.graveYard.length-1]
        let yOffset = drawOnTop ? -270 : 270
        topCard.x = windowWidth - 250
        topCard.y = windowHeight/2 + yOffset - (760 * Card.SCALE)/2
        topCard.draw()
      }

      fill(255)
      textSize(20)
      textAlign(CENTER)
      let yTextOffset = drawOnTop ? -270 + 380 * Card.SCALE : 270 + 380 * Card.SCALE
      text("Graveyard: " + player.graveYard.length, windowWidth - 250 + (540*Card.SCALE)/2, windowHeight/2 + yTextOffset)
      textAlign(LEFT)
    }

    drawPlayersBoard(player:Player, drawOnTop: boolean = false) {
      player.board.forEach(card => {
        let yOffset = drawOnTop ? -170 : 170;
        card.y = windowHeight/2 + yOffset - (760 * Card.SCALE)/2;
        // Center the cards:
        // windowWidth/2 is the center
        // player.board.indexOf(card) * 200 is the offset for each card (increased spacing)
        // player.board.length * 200 / 2 centers the group
        // + 100 is half a card spacing offset
        card.x = windowWidth/2 + (player.board.indexOf(card) * 200) - (player.board.length * 200 / 2) + 100 - (540 * Card.SCALE / 2)
        card.draw(this.attackers.indexOf(card)!=-1)
      })
    }
    
    drawPlayersHand(player:Player, drawOnTop = false) {
      let displayArray = player.hand.slice()

      let isCardHovered = displayArray.filter(card => card.checkMouseIsOver())
      if(player == this.currentPlayer && isCardHovered.length > 0) {
        displayArray.sort((a, b) => {
          return Math.pow(b.getCenter().x - mouseX, 2) - Math.pow(a.getCenter().x - mouseX, 2)
        })
      }

      displayArray.forEach(card => {
        card.x = windowWidth/2 + player.hand.indexOf(card)*140 - player.hand.length/2 * 140
          
        card.y = drawOnTop ? 10 : windowHeight - 200;

        let highlighted = false
        if(this.selectedCard == card) {
          card.y += drawOnTop ? 100 : -100;
          highlighted = true
        }
        card.draw(highlighted)
      })
    }
}