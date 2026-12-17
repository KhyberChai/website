const partyForm = document.querySelector("#party-form");
const tiers = [...partyForm.querySelectorAll('input[name="Package"]')];
const guestCount = partyForm.elements.Guests;
const eventDate = document.querySelector("#party-event-date");
const eventTime = document.querySelector("#party-event-time");
const takeaway = partyForm.elements.Fulfilment;
const inclusions = document.querySelector("#party-inclusions");
const estimate = document.querySelector("#party-estimate");
const calculation = document.querySelector("#party-calculation");
const savings = document.querySelector("#party-savings");
const error = document.querySelector("#party-error");

const packages = {
  "Khyber Table": { starters: 1, grill: 1, sides: "Naan" },
  "Khyber Feast": { starters: 2, grill: 1, sides: "Naan, raita and salad" },
  "Tandoori Feast": { starters: 2, grill: 2, sides: "Naan, raita and salad" },
};

const menu = [
  {
    name: "Starters",
    limit: (tier) => tier.starters,
    dishes: ["Vegetable Samosas", "Chicken Samosas", "Veg Pakoras", "Mantu", "Dahi Bharay", "Samosa Chaat", "Chana (Papri) Chaat"],
  },
  {
    name: "Curries",
    limit: () => 1,
    dishes: ["Butter Chicken", "Chicken Handi", { name: "Beef Qourma", adjustment: 2 }, "Daal Gosht", "Kebab Masala", "Butter Paneer", "Channa Daal"],
  },
  {
    name: "Grill",
    limit: (tier) => tier.grill,
    dishes: ["Tandoori Chicken", "Boneless Chicken Tikka", "Chicken Malai Boti", "Seekh Kebab", { name: "Bihari Beef", adjustment: 2 }, "Paneer Tikka"],
  },
  {
    name: "Rice",
    limit: () => 1,
    dishes: ["Dum Chicken Biryani", "Kabuli Pulao", "Jeera Rice", "Chana Pulao"],
  },
  {
    name: "Dessert",
    limit: () => 1,
    dishes: ["Shahi Tukde", "Gulab Jamun", "Kheer", { name: "Gajar Halwa", adjustment: 2 }],
  },
];

const money = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });
const surreyClock = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Vancouver", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const weekdayHours = [[15 * 60, 22 * 60 + 30]];
const weekendHours = [[11 * 60, 15 * 60], [16 * 60, 22 * 60 + 30]];

function eventTimeOptions() {
  const { year, month, day, hour, minute } = Object.fromEntries(
    surreyClock.formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  const today = `${year}-${month}-${day}`;
  eventDate.min = today;
  if (!eventDate.value) return [new Option("Choose a date first", "")];
  if (eventDate.value < today) return [new Option("Choose today or a future date", "")];

  const weekday = eventDate.valueAsDate.getUTCDay();
  if (weekday === 1) return [new Option("Closed Mondays", "")];

  const nextMinute = eventDate.value === today ? Number(hour) * 60 + Number(minute) + 1 : 0;
  const windows = weekday === 0 || weekday === 6 ? weekendHours : weekdayHours;
  const times = [];
  for (const [opening, closing] of windows) {
    const firstSlot = Math.max(opening, Math.ceil(nextMinute / 15) * 15);
    for (let slot = firstSlot; slot < closing; slot += 15) {
      const hours = Math.floor(slot / 60);
      const minutes = String(slot % 60).padStart(2, "0");
      const label = `${hours % 12 || 12}:${minutes} ${hours < 12 ? "AM" : "PM"}`;
      times.push(new Option(label, label));
    }
  }
  return [new Option(times.length ? "Choose a time" : "No times left for this date", ""), ...times];
}

function updateEventTimes() {
  const selectedTime = eventTime.value;
  const options = eventTimeOptions();
  eventTime.replaceChildren(...options);
  if (options.some((option) => option.value === selectedTime)) {
    eventTime.value = selectedTime;
  }
}

function currentPackage() {
  return packages[partyForm.elements.Package.value];
}

function element(tag, className, value) {
  const node = document.createElement(tag);
  node.className = className;
  if (value) node.textContent = value;
  return node;
}

function formatAdjustment(adjustment) {
  return `+$${adjustment}`;
}

function makeGroup(category) {
  const fieldset = element("fieldset", "party-group");
  const legend = element("legend", "party-group-title", category.name);
  const count = element("span", "party-pick-count");
  count.setAttribute("aria-live", "polite");
  legend.append(" ", count);
  const choices = element("div", "party-choices");
  const inputs = category.dishes.map((dish) => {
    const { name, adjustment = 0 } = typeof dish === "string" ? { name: dish } : dish;
    const label = element("label", "party-choice");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = name;
    input.dataset.adjustment = adjustment;
    label.append(input, element("span", "party-dish-name", name));
    if (adjustment) {
      label.append(element("span", "party-dish-adjustment", formatAdjustment(adjustment)));
    }
    choices.append(label);
    return input;
  });
  fieldset.append(legend, choices);
  return { ...category, fieldset, count, inputs };
}

function selectedDishes(group) {
  return group.inputs.filter((input) => input.checked);
}

function updateMenu() {
  const tier = currentPackage();
  inclusions.textContent = `Included with your package: ${tier.sides}.`;
  for (const group of groups) {
    const limit = group.limit(tier);
    selectedDishes(group).slice(limit).forEach((input) => { input.checked = false; });
    const selected = selectedDishes(group).length;
    group.count.textContent = `Choose ${limit} · ${selected}/${limit} selected`;
  }
}

function updateEstimate() {
  const tier = tiers.find((input) => input.checked);
  const basePrice = Number(tier.labels[0].querySelector("data").value);
  const adjustment = groups.flatMap(selectedDishes).reduce((total, input) => total + Number(input.dataset.adjustment), 0);
  const unitPriceCents = (basePrice + adjustment) * 100;
  const discountPercent = Number(takeaway.dataset.discountPercent);
  const discountCents = takeaway.checked ? Math.round(unitPriceCents * discountPercent / 100) : 0;
  const discountedPriceCents = unitPriceCents - discountCents;
  const guests = guestCount.valueAsNumber;
  const hasGuests = guestCount.validity.valid && Number.isSafeInteger(guests) && Number.isSafeInteger(unitPriceCents * guests);
  estimate.textContent = "Enter your guest count";
  if (guestCount.validity.rangeUnderflow) {
    estimate.textContent = `Minimum ${guestCount.min} guests`;
  } else if (hasGuests) {
    estimate.textContent = money.format(discountedPriceCents * guests / 100);
  }
  calculation.textContent = `${hasGuests ? `${guests} × ` : ""}${money.format(discountedPriceCents / 100)} per person`;
  savings.hidden = !takeaway.checked;
  savings.textContent = takeaway.checked
    ? `${discountPercent}% takeaway discount saves ${money.format(discountCents * (hasGuests ? guests : 1) / 100)}${hasGuests ? "" : " per person"}`
    : "";
  return hasGuests;
}

const groups = menu.map(makeGroup);
const dishGroups = document.querySelector("#party-dish-groups");
dishGroups.append(...groups.map((group) => group.fieldset));
tiers.forEach((tier) => { tier.disabled = false; });

tiers.forEach((tier) => tier.addEventListener("change", () => {
  error.textContent = "";
  updateMenu();
  updateEstimate();
}));

dishGroups.addEventListener("change", (event) => {
  const group = groups.find((item) => item.fieldset.contains(event.target));
  const limit = group.limit(currentPackage());
  error.textContent = "";
  if (selectedDishes(group).length > limit) {
    event.target.checked = false;
    group.count.textContent = `${limit}/${limit} selected · Deselect to swap`;
    return;
  }
  updateMenu();
  updateEstimate();
});

guestCount.addEventListener("input", updateEstimate);
eventDate.addEventListener("input", updateEventTimes);
takeaway.addEventListener("change", updateEstimate);

partyForm.addEventListener("submit", (event) => {
  updateEventTimes();
  if (!eventDate.reportValidity() || !eventTime.reportValidity()) {
    event.preventDefault();
    return;
  }
  const tier = currentPackage();
  const missing = groups.find((group) => selectedDishes(group).length !== group.limit(tier));
  if (missing) {
    event.preventDefault();
    error.textContent = `Choose ${missing.limit(tier)} from ${missing.name.toLowerCase()} to complete your menu.`;
    missing.inputs[0].focus();
    return;
  }
  if (!updateEstimate()) {
    event.preventDefault();
    error.textContent = "Enter a valid guest count.";
    guestCount.focus();
    return;
  }
  document.querySelector("#party-menu-details").value = [
    ...groups.map((group) => {
      const dishes = selectedDishes(group).map((input) => {
        const adjustment = Number(input.dataset.adjustment);
        return adjustment ? `${input.value} (${formatAdjustment(adjustment)} per person)` : input.value;
      });
      return `${group.name}: ${dishes.join(", ")}`;
    }),
    `Included sides: ${tier.sides}`,
  ].join("\n");
  document.querySelector("#party-subtotal-details").value =
    [`${estimate.textContent} CAD before tax (${calculation.textContent})`, savings.textContent].filter(Boolean).join("\n");
});

updateMenu();
updateEstimate();
updateEventTimes();
document.querySelector("#party-builder").hidden = false;
document.querySelector("#party-fallback").hidden = true;
