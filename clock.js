const KEY = "meeting-tools"
const MIN_BUDGET_MS = 30000
const IDLE_RUN = { start: 0, idx: -1, turn: 0, order: [] }

const $ = (selector) => document.querySelector(selector)

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}

const state = { roster: "", absent: [], minutes: 25, wrap: 3, run: IDLE_RUN, ...load() }

const save = () => localStorage.setItem(KEY, JSON.stringify(state))

const parseRoster = (text) =>
  text
    .split("\n")
    .map((line) => {
      const [head, ...rest] = line.split(":")
      const [name, members] = rest.length ? [head.trim(), rest.join(":")] : ["Everyone", head]
      return { name, people: members.split(",").map((person) => person.trim()).filter(Boolean) }
    })
    .filter((group) => group.people.length)

const shuffle = (items) => {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const present = () => {
  const people = parseRoster(state.roster).flatMap((group) => group.people)
  return [...new Set(people)].filter((person) => !state.absent.includes(person))
}

const started = () => state.run.start > 0

const syncOrder = () => {
  if (started()) return
  const here = present()
  const kept = state.run.order.filter((person) => here.includes(person))
  state.run.order = [...kept, ...shuffle(here.filter((person) => !kept.includes(person)))]
}

const totalMs = () => state.minutes * 60000
const reserveMs = () => state.wrap * 60000

const format = (ms) => {
  const seconds = Math.floor(Math.abs(ms) / 1000)
  return `${ms < 0 ? "-" : ""}${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}

const turnBudget = () => {
  const { start, turn, idx, order } = state.run
  return Math.max(MIN_BUDGET_MS, (start + totalMs() - reserveMs() - turn) / (order.length - idx))
}

const tick = () => {
  const { start, idx, turn, order } = state.run
  const left = $("#left")
  const who = $("#who")
  const turnEl = $("#turn")
  if (!start) {
    left.textContent = format(totalMs())
    left.classList.remove("stage__time--over")
    who.textContent = order.length ? "Not started" : "Add people below"
    turnEl.textContent = ""
    turnEl.classList.remove("stage__turn--over")
    return
  }
  const now = Date.now()
  const remaining = start + totalMs() - now
  left.textContent = format(remaining)
  left.classList.toggle("stage__time--over", remaining < 0)
  if (idx >= order.length) {
    who.textContent = "Wrap-up"
    turnEl.textContent = remaining < 0 ? "Over time" : ""
    turnEl.classList.toggle("stage__turn--over", remaining < 0)
    return
  }
  const budget = turnBudget()
  const used = now - turn
  who.textContent = order[idx]
  turnEl.textContent = `${format(budget - used)} of ${format(budget)}${used > budget ? " over" : ""}`
  turnEl.classList.toggle("stage__turn--over", used > budget)
}

const renderOrder = () => {
  const { idx, order } = state.run
  $("#order").replaceChildren(
    ...order.map((person, i) => {
      const item = document.createElement("li")
      item.className = "order__item"
      if (started() && i < idx) item.classList.add("order__item--done")
      if (started() && i === idx) item.classList.add("order__item--now")
      item.textContent = person
      return item
    }),
  )
}

const chip = (label, pressed, className, onClick) => {
  const button = document.createElement("button")
  button.type = "button"
  button.className = className
  button.textContent = label
  button.setAttribute("aria-pressed", String(pressed))
  button.addEventListener("click", onClick)
  return button
}

const setAbsent = (people, isAbsent) => {
  const rest = state.absent.filter((person) => !people.includes(person))
  state.absent = isAbsent ? [...rest, ...people] : rest
  syncOrder()
  save()
  render()
}

const renderAttendance = () => {
  $("#attendance").replaceChildren(
    ...parseRoster(state.roster).map((group) => {
      const row = document.createElement("div")
      row.className = "attendance__group"
      const everyoneHere = group.people.every((person) => !state.absent.includes(person))
      row.append(
        chip(group.name, everyoneHere, "attendance__group-chip", () => setAbsent(group.people, everyoneHere)),
        ...group.people.map((person) => {
          const here = !state.absent.includes(person)
          return chip(person, here, "attendance__person", () => setAbsent([person], here))
        }),
      )
      return row
    }),
  )
}

const render = () => {
  renderAttendance()
  renderOrder()
  $("#start").disabled = started() || !state.run.order.length
  $("#next").disabled = !started() || state.run.idx >= state.run.order.length
  $("#shuffle").disabled = started()
  tick()
}

const setSetupOpen = (open) => {
  $(".setup").open = open
}

const go = (idx) => {
  state.run = { ...state.run, idx, turn: Date.now() }
  save()
  render()
}

const next = () => {
  if (!started()) {
    if (!state.run.order.length) return
    state.run.start = Date.now()
    setSetupOpen(false)
    go(0)
  } else if (state.run.idx < state.run.order.length) {
    go(state.run.idx + 1)
  }
}

const bindNumber = (selector, key) => {
  const input = $(selector)
  input.value = state[key]
  input.addEventListener("input", () => {
    state[key] = Math.max(0, Number.parseFloat(input.value) || 0)
    save()
    tick()
  })
}

const bindClick = (selector, handler) =>
  $(selector).addEventListener("click", (event) => {
    handler()
    event.currentTarget.blur()
  })

$("#roster").value = state.roster
$("#roster").addEventListener("input", (event) => {
  state.roster = event.target.value
  syncOrder()
  save()
  render()
})

bindNumber("#minutes", "minutes")
bindNumber("#wrap", "wrap")
bindClick("#start", next)
bindClick("#next", next)
bindClick("#shuffle", () => {
  state.run.order = shuffle(state.run.order)
  save()
  render()
})
bindClick("#reset", () => {
  state.run = { ...IDLE_RUN }
  setSetupOpen(true)
  syncOrder()
  save()
  render()
})

document.addEventListener("keydown", (event) => {
  if (event.target.closest("input, textarea, select, button, summary")) return
  if (event.key === " " || event.key.toLowerCase() === "n") {
    event.preventDefault()
    next()
  }
})

syncOrder()
setSetupOpen(!started())
render()
setInterval(tick, 250)
