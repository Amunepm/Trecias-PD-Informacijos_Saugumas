const pInput = document.getElementById("p");
const qInput = document.getElementById("q");
const inputText = document.getElementById("inputText");

const encryptButton = document.getElementById("encryptButton");
const decryptButton = document.getElementById("decryptButton");
const saveButton = document.getElementById("saveButton");
const fileInput = document.getElementById("fileInput");

const publicKeyOutput = document.getElementById("publicKeyOutput");
const privateKeyOutput = document.getElementById("privateKeyOutput");
const encryptedOutput = document.getElementById("encryptedOutput");
const decryptedOutput = document.getElementById("decryptedOutput");

function isPrime(number) {
  if (number < 2n) {
    return false;
  }

  for (let i = 2n; i * i <= number; i++) {
    if (number % i === 0n) {
      return false;
    }
  }

  return true;
}

function gcd(a, b) {
  while (b !== 0n) {
    const temp = b;
    b = a % b;
    a = temp;
  }

  return a;
}

function extendedGcd(a, b) {
  if (b === 0n) {
    return { gcd: a, x: 1n, y: 0n };
  }

  const result = extendedGcd(b, a % b);

  return {
    gcd: result.gcd,
    x: result.y,
    y: result.x - (a / b) * result.y,
  };
}

function modInverse(e, phi) {
  const result = extendedGcd(e, phi);

  if (result.gcd !== 1n) {
    return null;
  }

  return ((result.x % phi) + phi) % phi;
}

function modPow(base, exponent, modulus) {
  if (modulus === 1n) {
    return 0n;
  }

  let result = 1n;
  let currentBase = base % modulus;
  let currentExponent = exponent;

  while (currentExponent > 0n) {
    if (currentExponent % 2n === 1n) {
      result = (result * currentBase) % modulus;
    }

    currentBase = (currentBase * currentBase) % modulus;
    currentExponent = currentExponent / 2n;
  }

  return result;
}

function findPublicExponent(phi) {
  for (let e = 3n; e < phi; e += 2n) {
    if (gcd(e, phi) === 1n) {
      return e;
    }
  }

  return null;
}

function generateKeys() {
  const pValue = pInput.value.trim();
  const qValue = qInput.value.trim();

  if (pValue === "" || qValue === "") {
    publicKeyOutput.value = "Klaida: iveskite p ir q.";
    privateKeyOutput.value = "";
    return null;
  }

  const p = BigInt(pValue);
  const q = BigInt(qValue);

  if (!isPrime(p) || !isPrime(q)) {
    publicKeyOutput.value = "Klaida: p ir q turi buti pirminiai skaiciai.";
    privateKeyOutput.value = "";
    return null;
  }

  if (p === q) {
    publicKeyOutput.value = "Klaida: p ir q negali buti vienodi.";
    privateKeyOutput.value = "";
    return null;
  }

  const n = p * q;
  const phi = (p - 1n) * (q - 1n);
  const e = findPublicExponent(phi);

  if (e === null) {
    publicKeyOutput.value = "Klaida: nepavyko rasti viesojo rakto eksponentes.";
    privateKeyOutput.value = "";
    return null;
  }

  const d = modInverse(e, phi);

  if (d === null) {
    publicKeyOutput.value = "Klaida: nepavyko rasti privataus rakto.";
    privateKeyOutput.value = "";
    return null;
  }

  publicKeyOutput.value = `e = ${e}, n = ${n}`;
  privateKeyOutput.value = `d = ${d}, n = ${n}`;

  return { p, q, n, phi, e, d };
}

function textToNumbers(text) {
  const numbers = [];

  for (let i = 0; i < text.length; i++) {
    numbers.push(BigInt(text.charCodeAt(i)));
  }

  return numbers;
}

function numbersToText(numbers) {
  let text = "";

  for (let i = 0; i < numbers.length; i++) {
    text += String.fromCharCode(Number(numbers[i]));
  }

  return text;
}

function encryptText() {
  const text = inputText.value;

  if (text.trim() === "") {
    encryptedOutput.value = "Klaida: iveskite teksta sifravimui.";
    return;
  }

  const keys = generateKeys();

  if (!keys) {
    encryptedOutput.value = "";
    return;
  }

  const { n, e } = keys;
  const messageNumbers = textToNumbers(text);

  for (let i = 0; i < messageNumbers.length; i++) {
    if (messageNumbers[i] >= n) {
      encryptedOutput.value =
        "Klaida: pasirinkti p ir q yra per mazi siam tekstui.";
      return;
    }
  }

  const encryptedNumbers = messageNumbers.map((number) => modPow(number, e, n));

  encryptedOutput.value = encryptedNumbers
    .map((number) => number.toString())
    .join(" ");
}

function decryptText() {
  const encryptedText = encryptedOutput.value.trim();

  if (encryptedText === "") {
    decryptedOutput.value = "Klaida: nera uzsifruoto teksto.";
    return;
  }

  const keys = generateKeys();

  if (!keys) {
    decryptedOutput.value = "";
    return;
  }

  const { n, d } = keys;

  try {
    const encryptedNumbers = encryptedText
      .split(" ")
      .filter((value) => value !== "")
      .map((value) => BigInt(value));

    const decryptedNumbers = encryptedNumbers.map((number) =>
      modPow(number, d, n),
    );

    const decryptedText = numbersToText(decryptedNumbers);
    decryptedOutput.value = decryptedText;
  } catch (error) {
    decryptedOutput.value = "Klaida: neteisingas uzsifruoto teksto formatas.";
  }
}

function saveToFile() {
  const encryptedText = encryptedOutput.value.trim();
  const publicKey = publicKeyOutput.value.trim();

  if (encryptedText === "") {
    encryptedOutput.value = "Klaida: nera ka issaugoti.";
    return;
  }

  const content =
    "PUBLIC_KEY:\n" + publicKey + "\n\nENCRYPTED_TEXT:\n" + encryptedText;

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "rsa_encrypted.txt";
  link.click();

  URL.revokeObjectURL(url);
}

function loadFromFile(event) {
  const file = event.target.files[0];

  if (!file) {
    return;
  }

  const reader = new FileReader();

  reader.onload = function (e) {
    const content = e.target.result;
    const publicKeyMatch = content.match(
      /PUBLIC_KEY:\s*([\s\S]*?)\n\s*\nENCRYPTED_TEXT:/,
    );
    const encryptedMatch = content.match(/ENCRYPTED_TEXT:\s*([\s\S]*)/);

    if (!publicKeyMatch || !encryptedMatch) {
      decryptedOutput.value = "Klaida: neteisingas failo formatas.";
      return;
    }

    publicKeyOutput.value = publicKeyMatch[1].trim();
    privateKeyOutput.value = "";
    encryptedOutput.value = encryptedMatch[1].trim();
    decryptedOutput.value = "";
  };

  reader.readAsText(file, "UTF-8");
}

encryptButton.addEventListener("click", encryptText);
decryptButton.addEventListener("click", decryptText);
saveButton.addEventListener("click", saveToFile);
fileInput.addEventListener("change", loadFromFile);
