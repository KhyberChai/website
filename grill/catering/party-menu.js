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
const customBase = document.querySelector("#party-custom-base");
const customBaseSelect = document.querySelector("#party-base");
const breakdown = document.querySelector("#party-breakdown");
const adjustmentCopy = document.querySelector("#party-adjustment-copy");
const packageTip = document.querySelector("#party-package-tip");
// A second grill choice is the $4 step from Khyber Feast to Tandoori Feast.
// The $4 Table-to-Feast step includes a starter ($3) plus raita and salad ($1).
const extraPrices = { Starters: 3, Curries: 4, Grill: 4, Rice: 2, Dessert: 2 };
const maxExtra = { Starters: 2, Curries: 2, Grill: 2, Rice: 1, Dessert: 1 };
const dishLabels = { Starters: "starter", Curries: "curry", Grill: "grill", Rice: "rice", Dessert: "dessert" };
const isCustom = () => partyForm.elements.Package.value === "Build your own";

const packages = {
  "Khyber Table": { starters: 1, grill: 1, sides: "Naan" },
  "Khyber Feast": { starters: 2, grill: 1, sides: "Naan, raita and salad" },
  "Tandoori Feast": { starters: 2, grill: 2, sides: "Naan, raita and salad" },
  "Ultimate Feast": { starters: 2, curries: 2, grill: 3, rice: 2, dessert: 2, sides: "Naan, raita and salad" },
};

const menu = [
  {
    name: "Starters",
    limit: (tier) => tier.starters,
    dishes: ["Vegetable Samosas", "Chicken Samosas", "Veg Pakoras", { name: "Mantu", adjustment: 2 }, "Dahi Bharay", "Samosa Chaat", "Chana (Papri) Chaat"],
  },
  {
    name: "Curries",
    limit: (tier) => tier.curries || 1,
    dishes: ["Butter Chicken", "Chicken Handi", { name: "Beef Qourma", adjustment: 2 }, "Daal Gosht", "Kebab Masala", "Butter Paneer", "Channa Daal"],
  },
  {
    name: "Grill",
    limit: (tier) => tier.grill,
    dishes: ["Tandoori Chicken", "Boneless Chicken Tikka", "Chicken Malai Boti", "Seekh Kebab", { name: "Bihari Beef", adjustment: 2 }, "Paneer Tikka"],
  },
  {
    name: "Rice",
    limit: (tier) => tier.rice || 1,
    dishes: ["Dum Chicken Biryani", "Kabuli Pulao", "Jeera Rice", "Chana Pulao"],
  },
  {
    name: "Dessert",
    limit: (tier) => tier.dessert || 1,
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
    const firstHour = Math.ceil(Math.max(opening, nextMinute) / 60);
    for (let hour = firstHour; hour * 60 < closing; hour += 1) {
      const label = `${hour % 12 || 12}:00 ${hour < 12 ? "AM" : "PM"}`;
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
  return packages[isCustom() ? customBaseSelect.value : partyForm.elements.Package.value];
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
  const countControl = element("div", "party-custom-count");
  const countLabel = element("label", "", "Number of dishes");
  const countSelect = document.createElement("select");
  countSelect.setAttribute("aria-label", `Number of ${dishLabels[category.name]} dishes`);
  countLabel.append(countSelect);
  countControl.append(countLabel);
  fieldset.append(legend, countControl, choices);
  return { ...category, fieldset, count, countControl, countSelect, inputs };
}

function selectedDishes(group) {
  return group.inputs.filter((input) => input.checked);
}

function targetCount(group, tier) {
  return isCustom() ? Number(group.countSelect.value) : group.limit(tier);
}

function updateCountControls() {
  const tier = currentPackage();
  customBase.hidden = !isCustom();
  customBaseSelect.disabled = !isCustom();
  adjustmentCopy.textContent = isCustom()
    ? "Select your dishes first. Your estimated quote appears once the menu is complete."
    : "Dish price adjustments are per person.";
  for (const group of groups) {
    const base = group.limit(tier);
    const minimum = group.name === "Starters" ? 0 : base;
    const maximum = Math.min(group.dishes.length, base + maxExtra[group.name]);
    const current = group.countSelect.options.length ? Number(group.countSelect.value) : base;
    group.countSelect.replaceChildren(...Array.from(
      { length: maximum - minimum + 1 },
      (_, offset) => {
        const n = minimum + offset;
        return new Option(`${n} ${n === 1 ? "dish" : "dishes"}`, String(n));
      },
    ));
    group.countSelect.value = String(current >= minimum && current <= maximum ? current : base);
    group.countControl.hidden = !isCustom();
    group.fieldset.classList.toggle("party-custom-group", isCustom());
  }
}

function resetCountControls() {
  for (const group of groups) group.countSelect.replaceChildren();
}

function updateMenu() {
  const tier = currentPackage();
  inclusions.textContent = `Included with your package: ${tier.sides}.`;
  for (const group of groups) {
    const limit = targetCount(group, tier);
    selectedDishes(group).slice(limit).forEach((input) => { input.checked = false; });
    const selected = selectedDishes(group).length;
    group.count.textContent = `Choose ${limit} · ${selected}/${limit} selected`;
  }
}

function updateEstimate() {
  const tier = currentPackage();
  const baseName = isCustom() ? customBaseSelect.value : partyForm.elements.Package.value;
  const basePrice = Number(tiers.find((input) => input.value === baseName).labels[0].querySelector("data").value);
  const premiums = groups.flatMap(selectedDishes).reduce((total, input) => total + Number(input.dataset.adjustment), 0);
  const changes = [];
  let extras = 0;
  if (isCustom()) {
    for (const group of groups) {
      const difference = targetCount(group, tier) - group.limit(tier);
      if (difference > 0) {
        const charge = difference * extraPrices[group.name];
        extras += charge;
        const dish = dishLabels[group.name];
        changes.push(`${difference} extra ${dish} ${difference === 1 ? "dish" : "dishes"} +${money.format(charge)}/person`);
      } else if (group.name === "Starters" && difference < 0) {
        const credit = -difference * 2;
        extras -= credit;
        changes.push(`${-difference} starter ${difference === -1 ? "credit" : "credits"} −${money.format(credit)}/person`);
      }
    }
  }
  if (premiums) changes.push(`Premium dishes +${money.format(premiums)}/person`);
  packageTip.hidden = !isCustom() || customBaseSelect.value !== "Khyber Feast"
    || groups.find((group) => group.name === "Grill").countSelect.value !== "2";
  packageTip.textContent = packageTip.hidden ? ""
    : "Tip: Your second grill dish matches the $36/person Tandoori Feast. Choose that base for the standard package.";
  const unitPriceCents = (basePrice + extras + premiums) * 100;
  const discountPercent = Number(takeaway.dataset.discountPercent);
  const discountCents = takeaway.checked ? Math.round(unitPriceCents * discountPercent / 100) : 0;
  const discountedPriceCents = unitPriceCents - discountCents;
  const guests = guestCount.valueAsNumber;
  const hasGuests = guestCount.validity.valid && Number.isSafeInteger(guests) && Number.isSafeInteger(unitPriceCents * guests);
  const complete = groups.every((group) => selectedDishes(group).length === targetCount(group, tier));
  const showQuote = hasGuests && (!isCustom() || complete);
  estimate.textContent = guestCount.validity.rangeUnderflow
    ? `Minimum ${guestCount.min} guests`
    : (hasGuests && isCustom() ? "Complete your dish selections to see your quote" : "Enter your guest count");
  if (showQuote) {
    estimate.textContent = money.format(discountedPriceCents * guests / 100);
  }
  calculation.textContent = showQuote ? `${guests} × ${money.format(discountedPriceCents / 100)} per person` : "";
  breakdown.hidden = !showQuote || !isCustom();
  breakdown.textContent = breakdown.hidden
    ? ""
    : [`Based on ${baseName} ${money.format(basePrice)}/person`, ...changes].join(" · ");
  savings.hidden = !showQuote || !takeaway.checked;
  savings.textContent = savings.hidden ? ""
    : `${discountPercent}% takeaway discount saves ${money.format(discountCents * guests / 100)}`;
  return showQuote;
}

const groups = menu.map(makeGroup);
const dishGroups = document.querySelector("#party-dish-groups");
dishGroups.append(...groups.map((group) => group.fieldset));
tiers.forEach((tier) => { tier.disabled = false; });
updateCountControls();

tiers.forEach((tier) => tier.addEventListener("change", () => {
  error.textContent = "";
  if (isCustom()) resetCountControls();
  updateCountControls();
  updateMenu();
  updateEstimate();
}));

customBaseSelect.addEventListener("change", () => {
  error.textContent = "";
  resetCountControls();
  updateCountControls();
  updateMenu();
  updateEstimate();
});

dishGroups.addEventListener("change", (event) => {
  const group = groups.find((item) => item.fieldset.contains(event.target));
  error.textContent = "";
  if (event.target === group.countSelect) {
    updateMenu();
    updateEstimate();
    return;
  }
  const limit = targetCount(group, currentPackage());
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
  const missing = groups.find((group) => selectedDishes(group).length !== targetCount(group, tier));
  if (missing) {
    event.preventDefault();
    error.textContent = `Choose ${targetCount(missing, tier)} from ${missing.name.toLowerCase()} to complete your menu.`;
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
    ...(isCustom() ? [`Custom base package: ${customBaseSelect.value}`, ...groups.map((group) =>
      `${group.name} dishes requested: ${targetCount(group, tier)}`)] : []),
  ].join("\n");
  document.querySelector("#party-subtotal-details").value =
    [`${estimate.textContent} CAD before tax (${calculation.textContent})`, breakdown.textContent, savings.textContent].filter(Boolean).join("\n");
});

updateMenu();
updateEstimate();
updateEventTimes();
document.querySelector("#party-builder").hidden = false;
document.querySelector("#party-fallback").hidden = true;

