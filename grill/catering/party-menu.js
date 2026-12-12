const partyForm = document.querySelector("#party-form");
const tiers = [...partyForm.querySelectorAll('input[name="Package"]')];
const guestCount = partyForm.elements.Guests;
const inclusions = document.querySelector("#party-inclusions");
const estimate = document.querySelector("#party-estimate");
const calculation = document.querySelector("#party-calculation");
const error = document.querySelector("#party-error");

const packages = {
  "Khyber Table": { starters: 1, bbq: 0, sides: "Naan" },
  "Khyber Feast": { starters: 2, bbq: 0, sides: "Naan, raita and salad" },
  "Tandoori Feast": { starters: 2, bbq: 1, sides: "Naan, raita and salad" },
};

const menu = [
  {
    name: "Starters",
    limit: (tier) => tier.starters,
    dishes: ["Vegetable Samosas", "Chicken Samosas", "Veg Pakoras", "Mantu", "Dahi Bharay", "Samosa Chaat", "Chana (Papri) Chaat"],
  },
  {
    name: "Rice",
    limit: () => 1,
    dishes: ["Dum Chicken Biryani", "Kabuli Pulao", "Jeera Rice"],
  },
  {
    name: "Curries",
    limit: () => 2,
    dishes: ["Butter Chicken", "Chicken Handi", "Beef Korma", "Daal Gosht", "Kebab Masala", "Butter Paneer", "Channa Daal"],
  },
  {
    name: "Tandoori BBQ",
    limit: (tier) => tier.bbq,
    dishes: ["Tandoori Chicken", "Boneless Chicken Tikka", "Chicken Malai Boti", "Seekh Kebab", "Bihari Beef", "Paneer Tikka"],
  },
  {
    name: "Dessert",
    limit: () => 1,
    dishes: ["Gulab Jamun", "Shahi Tukre"],
  },
];

const money = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });

function currentPackage() {
  return packages[partyForm.elements.Package.value];
}

function element(tag, className, value) {
  const node = document.createElement(tag);
  node.className = className;
  if (value) node.textContent = value;
  return node;
}

function makeGroup(category) {
  const fieldset = element("fieldset", "party-group");
  const legend = element("legend", "party-group-title", category.name);
  const count = element("span", "party-pick-count");
  count.setAttribute("aria-live", "polite");
  legend.append(" ", count);
  const choices = element("div", "party-choices");
  const inputs = category.dishes.map((dish) => {
    const label = element("label", "party-choice");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = dish;
    label.append(input, element("span", "party-dish-name", dish));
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
    group.fieldset.hidden = limit === 0;
    group.count.textContent = `Choose ${limit} · ${selected}/${limit} selected`;
    group.inputs.forEach((input) => { input.disabled = limit === 0; });
  }
}

function updateEstimate() {
  const tier = tiers.find((input) => input.checked);
  const price = Number(tier.labels[0].querySelector("data").value);
  const guests = guestCount.valueAsNumber;
  const hasGuests = guestCount.validity.valid && Number.isSafeInteger(guests) && Number.isSafeInteger(price * guests);
  estimate.textContent = hasGuests ? money.format(price * guests) : "Enter your guest count";
  calculation.textContent = hasGuests ? `${guests} × ${money.format(price)} per person` : "";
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
});

guestCount.addEventListener("input", updateEstimate);

partyForm.addEventListener("submit", (event) => {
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
    ...groups
      .filter((group) => group.limit(tier))
      .map((group) => `${group.name}: ${selectedDishes(group).map((input) => input.value).join(", ")}`),
    `Included sides: ${tier.sides}`,
  ].join("\n");
  document.querySelector("#party-subtotal-details").value =
    `${estimate.textContent} CAD before tax (${calculation.textContent})`;
});

updateMenu();
updateEstimate();
document.querySelector("#party-builder").hidden = false;
document.querySelector("#party-fallback").hidden = true;
