import { createApp, useTemplateRef, ref } from 'vue'

const app = {
	data() {
		return {
			newPlayerName: '',
			allPlayers: [],
			allTeams: [
				{
					id: 1,
					players: []
				}
			],
			draggedPlayer: null,
			disableSave: false
		}
	},
	computed: {
		allPlayersSorted() {
			const allPlayersCopy = this.allPlayers.map((i) => i)
			const sortedList = allPlayersCopy.sort((a, b) => {
				const name1 = a.name.toLowerCase()
				const name2 = b.name.toLowerCase()
				if (name1 > name2) return 1
				if (name1 < name2) return -1
				return 0
			})
			return sortedList.sort((a, b) => {
				if (b.isMarked) return 1
				if (a.isMarked) return -1
				return 0
			})
		}
	},
	watch: {
		allPlayers: {
			handler(newValue, oldValue) {
				this.saveState()
			},
			deep: true
		},
		allTeams: {
			handler(newValue, oldValue) {
				this.saveState()
			},
			deep: true
		}
	},
	mounted() {
		//...
		this.loadState()
		console.log('mounted')
	},

	methods: {
		generateID() {
			const id = Math.floor(Math.random() * 100000) * Date.now()
			return id
		},

		saveState() {
			if (this.disableSave) {
				return
			}

			console.log('saving')

			const data = {
				allTeams: this.allTeams,
				allPlayers: this.allPlayers
			}
			localStorage.data = JSON.stringify(data)
		},

		loadState() {
			let data = localStorage.data
			if (!data) {
				return
			}

			data = JSON.parse(data)

			this.allPlayers = data.allPlayers
			this.allTeams = data.allTeams
		},

		addNewPlayer() {
			if (this.newPlayerName === '') {
				return
			}

			const newPlayer = {
				id: this.generateID(),
				name: this.newPlayerName,
				isMarked: false
			}

			this.allPlayers.push(newPlayer)
			this.newPlayerName = ''
		},

		addNewTeam() {
			const vm = this
			const newTeam = {
				id: vm.allTeams.length + 1,
				players: []
			}

			this.allTeams.push(newTeam)
		},

		removeTeam() {
			if (this.allTeams.length === 1) {
				return
			}

			// If team has players --> put them back into the draft list
			this.restoreAllPlayersToDraftList(true)

			this.allTeams.pop()
		},

		restoreAllPlayersToDraftList(fromTeam = false) {
			const lastIndex = this.allTeams.length - 1

			if (fromTeam) {
				this.allPlayers = [...this.allPlayers, ...this.allTeams[lastIndex].players]
			} else {
				const allTeamPlayes = this.allTeams.map((team) => team.players)
				this.allPlayers = [...this.allPlayers, ...allTeamPlayes.flat()]
				this.allTeams.forEach((team) => {
					team.players = []
				})
			}
		},

		playerDragStart($event, fromList) {
			const playerID = Number($event.currentTarget.dataset.playerId)
			const playerElem = $event.currentTarget
			let player

			if (fromList === 'allPlayers') {
				player = this[fromList].filter((player) => player.id === playerID)[0]
			} else {
				this[fromList].forEach((team) => {
					team.players.forEach((teamPlayer) => {
						if (teamPlayer.id === playerID) {
							player = teamPlayer
						}
					})
				})
			}

			setTimeout(() => {
				this.disableAllTeamPlayers()
			})

			playerElem.classList.add('dragging')
			this.draggedPlayer = player
		},

		playerDragEnd($event) {
			const player = $event.currentTarget
			player.classList.remove('dragging')
			this.enableAllTeamPlayers()
		},

		playerDrop($event, toTeam = false) {
			const team = $event.currentTarget
			this.stopListeningForNewPlayer($event)
			if (toTeam) {
				this.movePlayertoDraftList(this.draggedPlayer)
				return
			}

			if (team?.dataset?.teamId) {
				this.movePlayerToTeam(team.dataset.teamId, this.draggedPlayer)
			}
		},

		allowDrop($event) {
			console.log('dragging')
		},

		listenForNewPlayer($event) {
			const team = $event.currentTarget
			team.classList.add('dropping-player')
		},

		stopListeningForNewPlayer($event) {
			const team = $event.currentTarget
			team.classList.remove('dropping-player')
		},

		disableAllTeamPlayers() {
			const playerLists = [...this.$refs['player-list'], this.$refs['player-list-2']]
			playerLists.forEach((listElem) => {
				listElem.classList.add('static')
			})
		},

		enableAllTeamPlayers() {
			const playerLists = [...this.$refs['player-list'], this.$refs['player-list-2']]
			playerLists.forEach((listElem) => {
				listElem.classList.remove('static')
			})
		},

		movePlayerToTeam(teamID, player) {
			const id = Number(teamID)
			const team = this.allTeams.filter((team) => team.id === id)[0]

			this.removePlayerFromTeam(player.id)
			this.removePlayerFromDraftList(player.id)

			player.isMarked = false
			team.players.push(player)
		},

		movePlayertoDraftList(player) {
			this.removePlayerFromTeam(player.id)
			const allPlayerIDs = this.allPlayers.map((player) => player.id)
			if (!allPlayerIDs.includes(player.id)) {
				this.allPlayers.push(player)
			}
		},

		removePlayerFromDraftList(playerID) {
			const player = this.allPlayers.filter((player) => player.id === playerID)
			this.allPlayers = this.allPlayers.filter((player) => player.id !== playerID)
			return player
		},

		removePlayerFromTeam(playerID) {
			const allIDs = this.allPlayers.map((player) => player.id)
			// If true -> player is not moved from team
			// if (allIDs.includes(playerID)) {
			// 	return
			// }

			this.allTeams.forEach((team) => {
				team.players = team.players.filter((player) => {
					return player.id !== playerID
				})
			})
		},

		randomFillTeams() {
			// Disable saving
			this.disableSave = true

			// Exit clause
			const playerMax = Number(prompt('How many players on a team?'))
			if (!playerMax) {
				this.disableSave = false
				return
			}

			// Extract player IDs randomly
			const openSpots = playerMax * this.allTeams.length
			const availablePlayerAmount = this.allPlayers.length
			let availablePlayerIDs = this.allPlayers.map((player) => player.id)
			const markedPlayers = this.allPlayers.filter((player) => player.isMarked)
			const selectedPlayerIDs = []

			for (let i = 0; i < openSpots; i++) {
				if (markedPlayers.length) {
					const randomIndex = Math.floor(Math.random() * markedPlayers.length) - 1
					const randomMarkedPlayer = markedPlayers.splice(randomIndex, 1)[0]

					selectedPlayerIDs.push(randomMarkedPlayer.id)
					randomMarkedPlayer.isMarked = false

					availablePlayerIDs = availablePlayerIDs.filter((id) => {
						return id !== randomMarkedPlayer.id
					})

					// Return and continue iteration
					continue
				}

				const randomIndex = Math.floor(Math.random() * availablePlayerIDs.length) - 1
				const playerID = availablePlayerIDs.splice(randomIndex, 1)[0]

				selectedPlayerIDs.push(playerID)
			}

			const selectedPlayerIDsBackup = selectedPlayerIDs.map((i) => i)

			// Assign players based on IDs
			this.allTeams.forEach((team) => {
				const openSpots = playerMax - team.players.length

				for (let i = 0; i < openSpots; i++) {
					const randomIndex = Math.floor(Math.random() * selectedPlayerIDs.length - 1)
					const randomPlayerID = selectedPlayerIDs.splice(randomIndex, 1)[0]

					this.allPlayers.forEach((player) => {
						if (randomPlayerID === player.id) {
							team.players.push(player)
						}
					})
				}
			})

			// Remove players from draft list
			this.allPlayers = this.allPlayers.filter((player) => {
				return !selectedPlayerIDsBackup.includes(player.id)
			})

			// Allow saving
			this.disableSave = false
		},

		clearEverything() {
			const confirmed = confirm('This will delete all players and teams. Are you sure?')
			if (!confirmed) {
				return
			}

			this.allPlayers = []
			this.allTeams = [
				{
					id: 1,
					players: []
				}
			]
		},

		deletePlayer(player, listToDeleteFrom) {
			const confirmed = confirm('Are you sure you want to delete this player?')
			if (!confirmed) {
				return
			}

			this.disableSave = true

			const id = player.id
			if (listToDeleteFrom === 'allPlayers') {
				this.allPlayers = this.allPlayers.filter((player) => {
					return player.id !== id
				})
			} else {
				this.allTeams.forEach((team) => {
					team.players = team.players.filter((player) => {
						return player.id !== id
					})
				})
			}

			this.disableSave = false
		},

		markPlayer(player) {
			this.disableSave = true

			player.isMarked = !player.isMarked

			this.disableSave = false
		}
	}
}

createApp(app).mount('#app')
