// statCalc: descriptive statistics calculator

// 1. Get The html elements we need
const simpleTab = document.getElementById("simple-tab");
const frequencyTab = document.getElementById("frequency-tab");
const  simplePanel = document.getElementById("simple-panel");
const  frequencyPanel = document.getElementById("frequency-panel");
const simpleInput = document.getElementById("simple-input");
const frequencyRows = document.getElementById("frequency-rows");
const addRowButton = document.getElementById("add-row");
const calculateButton = document.getElementById("calculate-button");
const clearButton = document.getElementById("clear-button");
const errorMessage = document.getElementById("error-message");
const stepsContent = document.getElementById("steps-content");
const resultsGrid = document.querySelector(".results-grid");

let inputMode = "simple";

//2.Add median and mode result cards automatically.
// this means you do not need to edit index.html to add these two cards.
function addNewResultCards(){
  const newCards = [
    {id : "median-result", label: "Median"},
    {id : "mode-result", label: "mode"}
  ];

  newCards.forEach(card => {
    if(!document.getElementById(card.id)){
      const article = document.createElement("article");
      article.className = "result-item";
      
      const paragraph = document.createElement("p");
      paragraph.textContent = card.label;

      const strong = document.createElement("strong");
      strong.id = card.id;
      strong.textContent = "-";

      article.append(paragraph, strong);
      resultsGrid.appendChild(article);
    }
  });
}

addNewResultCards();

// 3. Switch between simple data and frequency table 
simpleTab.addEventListener("click", () =>{
  inputMode = "simple";
  simplePanel.hidden = false;
  frequencyPanel.hidden = true;
  simpleTab.classList.add("active");
  frequencyTab.classList.remove("active");
  simpleTab.setAttribute("aria-pressed", "true");
  frequencyTab.setAttribute("aria-pressed", "false");
  errorMessage.textContent = " ";
  
});

frequencyTab.addEventListener("click",() =>{
  inputMode = "frequency";
  simplePanel.hidden = true;
  frequencyPanel.hidden = false;
  
  frequencyTab.classList.add("active");
  simpleTab.classList.remove("active");
  
  frequencyTab.setAttribute("aria-pressed", "true");
  simpleTab.setAttribute("aria-pressed", "false");
  errorMessage.textContent = " "; 
});

// 4 .Add Another row to the frequency table
addRowButton.addEventListener("click", () =>{
  const rowNumber = frequencyRows.children.length + 1;
  const row = document.createElement("tr");

  row.innerHTML = `
    <td>
      <input class= "value-input" type="number" step="any" aria-label="Value row ${rowNumber}" placeholder="Value"></input>
    </td>

    <td>
      <input class= "frequency-input" type="number" min ="0" step="1" aria-label="Frequency row ${rowNumber}" placeholder="Frequency"></input>
    </td>
  `;
  
    frequencyRows.appendChild(row);
});

//5. Read data from the selected input method
function getData(){
  if(inputMode === "simple"){
    const rawText = simpleInput.value.trim();

    if(rawText === ""){
      throw new Error ("please enter some values first.");
    }

    // Accept commas, spaces , or new line as separators
    const pieces = rawText.split(/[,\s]+/).filter(piece => piece !== "");
    const values = pieces.map(Number);

    if(values.some(value => !Number.isFinite(value))){
      throw new Error("please enter valid numbers only.");
    }

    return values;
  }

  const valueInputs = frequencyRows.querySelectorAll(".value-input");
  const frequencyInputs = frequencyRows.querySelectorAll(".frequency-input");
  const values = [];

  for(let i=0; i<valueInputs.length; i++){
    const xText = valueInputs[i].value.trim();
    const nText = frequencyInputs[i].value.trim();

    // Ignore a row only when both cells are empty
    if(xText === "" && nText === "") continue;

    if(xText === "" || nText === ""){
      throw new Error(`please complete both cells in row ${i + 1}.`);
    }

    const x = Number(xText);
    const frequency = Number(nText);

    if(!Number.isFinite(x)){
      throw new Error (`The value in row ${i + 1} is invalid.`);
    }

    if(!Number.isInteger(frequency) || frequency < 0){
      throw new Error(`frequency in row ${i + 1} must be a whole number >= 0.`);
    }

    // Repeat x according to its frequency
    for(let j=0; j< frequency; j++){
      values.push(x);
    }
  }

  if(values.length === 0){
    throw new Error ("Enter at least one row with a positive frequency.");
  }

  return values;
}

// 6.calculate descriptive statistics(population formulas)
function calculateStatistics(values){
  const n = values.length;
  const sum = values.reduce((total, value) => total + value, 0);
  const mean = sum / n;

  const sortedValues = [...values].sort((a,b) => a - b);

   // quatilesn(median of lower and upper halves)
    const lowerHalf = sortedValues.slice(0, Math.floor(n / 2));
    const upperHalf = sortedValues.slice(Math.ceil(n / 2));

  const q1 = lowerHalf.length > 0 ? getMedian(lowerHalf)
    : null;

  const q3 =upperHalf.length > 0 ? getMedian(upperHalf)
    : null;

  const iqr = q3 - q1;
  
  const minimum = sortedValues[0];
  const maximum = sortedValues[n - 1];
  const range = maximum - minimum;

  // median
  let median;
  if(n % 2 === 1){
    median = sortedValues[Math.floor(n / 2)];
    
  }else{
    median = (
      sortedValues[n / 2 -1 ] + sortedValues[n / 2] ) / 2;
  }

  //Mode (they may be more than one mode)
  const frequencyMap = new Map();

  values.forEach(values => {
    frequencyMap.set(values, (frequencyMap.get(values) || 0 ) + 1);
  });

  const highestFrequency = Math.max(... frequencyMap.values());

  const modes = [...frequencyMap.entries()]
  .filter(([values, frequency]) => frequency === highestFrequency)
  .map(([values]) => values)
  .sort((a, b) => a - b);

  //if ever value accurs only once, there is no modde
  const modeText = highestFrequency === 1
  ? "No mode"
    : modes.map(value => formatNumber(value)).join(" , ");

  // mean absolute deviation
  const absoluteDeviationSum = values.reduce(
    (total, value) => total + Math.abs(value - mean), 0
  );
  const meanAbsoluteDeviation = absoluteDeviationSum / n;

  // population variance and standard deviation(divide by n)
  const squaredDeviationSum = values.reduce(
    (total, values) => total + (values - mean) ** 2, 0
  );

  const variance = squaredDeviationSum / n;
  const standardDeviation = Math.sqrt(variance);

  const coefficientOfVariation = mean !== 0
  ?(standardDeviation / Math.abs(mean)) * 100
    : null;
       
  return{
    n,
    sum,
    mean,
    sortedValues,
    minimum,
    maximum,
    range,
    median,
    modes,
    highestFrequency ,
    modeText,  
    absoluteDeviationSum,
    meanAbsoluteDeviation,
    squaredDeviationSum,
    variance, 
    standardDeviation,
    q1,
    q3,
    iqr,
    coefficientOfVariation
  };
  
}

function getMedian(arr){
  const n = arr.length;
  const middle = Math.floor(n / 2);

  if(n % 2 === 1){
    return arr[middle];
  }

  return (arr[middle - 1] + arr[middle]) / 2;
}
// format numbers to 4 decimal places
function formatNumber(number){
  return Number(Number(number).toFixed(4)).toString();
}

// 7. display results
function displayResults(result){
  document.getElementById("mean-result").textContent = formatNumber(result.mean);

  document.getElementById("median-result").textContent = formatNumber(result.median);
  
  document.getElementById("mode-result").textContent = result.modeText;
  
  document.getElementById("range-result").textContent = formatNumber(result.range);
  
  document.getElementById("mad-result").textContent = formatNumber(result.meanAbsoluteDeviation);
  
  document.getElementById("variance-result").textContent = formatNumber(result.variance);
  
  document.getElementById("std-result").textContent = formatNumber(result.standardDeviation);
  
  document.getElementById("minmax-result").textContent = `${formatNumber(result.minimum)} / ${formatNumber(result.maximum)}`;

  document.getElementById("sample-size").textContent = `n = ${result.n}`;

  document.getElementById("q1-result").textContent =
  formatNumber(result.q1);

document.getElementById("q3-result").textContent =
  formatNumber(result.q3);

document.getElementById("iqr-result").textContent =
  formatNumber(result.iqr);

document.getElementById("cv-result").textContent =
  result.coefficientOfVariation === null
    ? "Undefined"
    : formatNumber(result.coefficientOfVariation) + "%";
  
}

//8. Display formulas and calculation steps
function displaySteps(result){
  stepsContent.replaceChildren();

  const medianExplanation = result.n%2 === 1
  ? `Median: the middle value = ${formatNumber(result.median)}`
    : `Median: average of the two middle values = (${formatNumber(result.sortedValues[result.n / 2 - 1])} + ${formatNumber(result.sortedValues[result.n / 2])}) / 2 = ${formatNumber(result.median)}`;

  const modeExplanation = result.highestFrequency === 1
  ? "Mode: no mode (all values occur only once)."
    : `Mode: value(s) with the highest frequency (${result.highestFrequency}) = ${result.modeText}`;

  const lines = [
    `Number of observations: n = ${result.n}`,
 `Sorted data: ${result.sortedValues.map(formatNumber).join(", ")}`,
 `Sum of values: Σx = ${formatNumber(result.sum)}`,
 `Mean: x■ = Σx / n = ${formatNumber(result.sum)} / ${result.n} = ${formatNumber(result.mean)}`,
 medianExplanation,
 modeExplanation,
 `Range: maximum − minimum = ${formatNumber(result.maximum)} − ${formatNumber(result.minimum)} = ${formatNumber(result.range)}`,
 `Mean absolute deviation: Σ|x − x■| / n = ${formatNumber(result.absoluteDeviationSum)} / ${result.n} = ${formatNumber(result.meanAbsoluteDeviation)}`,
 `Variance (population): σ² = Σ(x − x■)² / n = ${formatNumber(result.squaredDeviationSum)} / ${result.n} = ${formatNumber(result.variance)}`,
 `Standard deviation: σ = √σ² = √${formatNumber(result.variance)} = ${formatNumber(result.standardDeviation)}`,
 `Q1: ${formatNumber(result.q1)}`,
  `Q3: ${formatNumber(result.q3)}`,
  `IQR: Q3 - Q1 = ${formatNumber(result.iqr)}`,
  `Coefficient of Variation: ${formatNumber(result.coefficientOfVariation)}%`,
  ];

  lines.forEach(line =>{
    const paragraph = document.createElement("p");
    paragraph.textContent = line;
    stepsContent.appendChild(paragraph);
  });
}

//9. Calculate button
calculateButton.addEventListener("click", () =>
  {
    errorMessage.textContent = "";

    try{
      const values = getData();
      const result = calculateStatistics(values);
      displayResults(result);
      displaySteps(result);
    }catch (error){
      errorMessage.textContent = error.message;
    }
  });

//10.clear inputs and results
clearButton.addEventListener("click", ()=>{
  simpleInput.value = "";

  frequencyRows.innerHTML = `
  <tr>
  <td><input class ="value-input" type="number" step="any" aria-label = "Value row 1" placeholder="0"></td>
  <td><input class ="frequency-input" type="number" min = "0" step="1" aria-label = "frequency row 1" placeholder="frequency"></td></tr>
  
  <tr>
  <td><input class ="value-input" type="number" step="any" aria-label = "Value row 2" placeholder="1"></td>
  <td><input class ="frequency-input" type="number" min = "0" step="1" aria-label = "frequency row 2" placeholder="frequency"></td></tr>
  
  <tr>
  <td><input class ="value-input" type="number" step="any" aria-label = "Value row 3" placeholder="2"></td>
  <td><input class ="frequency-input" type="number" min = "0" step="1" aria-label = "frequency row 3" placeholder="frequency"></td></tr>`;

  [
    "mean-result",
    "median-result",
    "mode-result",
    "range-result",
    "mad-result",
    "variance-result",
    "std-result",
    "minmax-result",
    "q1-result",
    "q3-result",
    "iqr-result",
    "cv-result"
  ].forEach(id =>{
    document.getElementById(id).textContent = "-";
  });

  document.getElementById("sample-size").textContent = "n = -";
  errorMessage.textContent = "";
  stepsContent.innerHTML = 
    '<p class = "hint"> Your calculation steps will appear here after you calculate.</p>';
});



