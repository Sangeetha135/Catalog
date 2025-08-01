/*
Problem: You are given a JSON file that contains `n` roots of a polynomial function. Each root is represented as:
  {
    "base": "<numeric base>",
    "value": "<string representing y value in that base>"
  }

The key for each entry is the x-coordinate of the point. You are also given:
- n: total number of roots
- k: number of roots required to determine the coefficients of the polynomial

Important:
- The polynomial is of degree m = k - 1
- You should use exactly k points to fit a polynomial of degree m using standard algebra (solve linear equations)
- Decode the y-values according to the specified base
- Use only the first k points to fit the polynomial
- Return the constant term `c` (the y-intercept or f(0))

Write a JavaScript program that:
1. Reads the JSON input from a file (e.g., input.json)
2. Decodes all the y-values
3. Selects the first k (x, y) points
4. Solves for the coefficients of the polynomial
5. Prints the constant term `c`

*/

const fs = require("fs");

// Function to decode a value from given base to decimal using BigInt
function decodeFromBase(value, base) {
  const baseNum = parseInt(base);
  let result = 0n; // Use BigInt
  const valueStr = value.toString().toLowerCase(); // Convert to lowercase for hex digits

  for (let i = 0; i < valueStr.length; i++) {
    const char = valueStr[i];
    let digit;

    // Handle digits 0-9
    if (char >= "0" && char <= "9") {
      digit = parseInt(char);
    }
    // Handle letters a-z for bases > 10
    else if (char >= "a" && char <= "z") {
      digit = char.charCodeAt(0) - "a".charCodeAt(0) + 10;
    } else {
      throw new Error(
        `Invalid character '${char}' in value '${value}' for base ${baseNum}`
      );
    }

    if (digit >= baseNum) {
      throw new Error(`Invalid digit ${digit} for base ${baseNum}`);
    }

    result = result * BigInt(baseNum) + BigInt(digit);
  }

  return result;
} // Fraction class to handle exact arithmetic
class Fraction {
  constructor(numerator, denominator = 1n) {
    if (denominator === 0n) {
      throw new Error("Denominator cannot be zero");
    }

    // Handle negative denominators
    if (denominator < 0n) {
      numerator = -numerator;
      denominator = -denominator;
    }

    // Simplify the fraction
    const gcd = this.gcd(numerator < 0n ? -numerator : numerator, denominator);
    this.num = numerator / gcd;
    this.den = denominator / gcd;
  }

  gcd(a, b) {
    while (b !== 0n) {
      [a, b] = [b, a % b];
    }
    return a;
  }

  add(other) {
    return new Fraction(
      this.num * other.den + other.num * this.den,
      this.den * other.den
    );
  }

  subtract(other) {
    return new Fraction(
      this.num * other.den - other.num * this.den,
      this.den * other.den
    );
  }

  multiply(other) {
    return new Fraction(this.num * other.num, this.den * other.den);
  }

  divide(other) {
    if (other.num === 0n) {
      throw new Error("Division by zero");
    }
    return new Fraction(this.num * other.den, this.den * other.num);
  }

  abs() {
    return new Fraction(this.num < 0n ? -this.num : this.num, this.den);
  }

  isGreaterThan(other) {
    return this.num * other.den > other.num * this.den;
  }

  toNumber() {
    return Number(this.num) / Number(this.den);
  }

  toString() {
    return this.den === 1n ? this.num.toString() : `${this.num}/${this.den}`;
  }
}

// Function to solve system of linear equations using Gaussian elimination with exact arithmetic
function gaussianElimination(matrix, constants) {
  const n = matrix.length;

  // Convert to fractions for exact arithmetic
  const fracMatrix = matrix.map((row) => row.map((val) => new Fraction(val)));
  const fracConstants = constants.map((val) => new Fraction(val));

  // Forward elimination
  for (let i = 0; i < n; i++) {
    // Find pivot
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (fracMatrix[k][i].abs().isGreaterThan(fracMatrix[maxRow][i].abs())) {
        maxRow = k;
      }
    }

    // Swap rows
    [fracMatrix[i], fracMatrix[maxRow]] = [fracMatrix[maxRow], fracMatrix[i]];
    [fracConstants[i], fracConstants[maxRow]] = [
      fracConstants[maxRow],
      fracConstants[i],
    ];

    // Make all rows below this one 0 in current column
    for (let k = i + 1; k < n; k++) {
      const factor = fracMatrix[k][i].divide(fracMatrix[i][i]);
      for (let j = i; j < n; j++) {
        fracMatrix[k][j] = fracMatrix[k][j].subtract(
          factor.multiply(fracMatrix[i][j])
        );
      }
      fracConstants[k] = fracConstants[k].subtract(
        factor.multiply(fracConstants[i])
      );
    }
  }

  // Back substitution
  const solution = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    solution[i] = fracConstants[i];
    for (let j = i + 1; j < n; j++) {
      solution[i] = solution[i].subtract(
        fracMatrix[i][j].multiply(solution[j])
      );
    }
    solution[i] = solution[i].divide(fracMatrix[i][i]);
  }

  return solution;
}

// Main function
function solveShamirSecret() {
  try {
    // Read the JSON input file
    const rawData = JSON.parse(fs.readFileSync("input.json", "utf8"));

    // Handle both single object and array of objects
    const dataArray = Array.isArray(rawData) ? rawData : [rawData];

    // Process each test case
    dataArray.forEach((data, index) => {
      //console.log(`\n=== Processing Test Case ${index + 1} ===`);

      const n = data.keys.n;
      const k = data.keys.k;

      //   console.log(`Total roots (n): ${n}`);
      //   console.log(`Roots needed (k): ${k}`);
      //   console.log(`Polynomial degree: ${k - 1}`);

      // Extract and decode all points
      const points = [];
      for (const key in data) {
        if (key !== "keys") {
          const x = BigInt(key); // Use BigInt for x-coordinate
          const base = data[key].base;
          const value = data[key].value;
          const y = decodeFromBase(value, base); // This now returns BigInt

          points.push({ x, y });
          //   console.log(
          //     `Point (${x}, ${y}) - decoded from "${value}" in base ${base}`
          //   );
        }
      }

      // Sort points by x-coordinate and take first k points
      points.sort((a, b) => {
        if (a.x < b.x) return -1;
        if (a.x > b.x) return 1;
        return 0;
      });
      const selectedPoints = points.slice(0, k);

      //console.log(`\nUsing first ${k} points:`);
      //   selectedPoints.forEach((point) => {
      //     console.log(`(${point.x}, ${point.y})`);
      //   });

      // Set up the system of linear equations
      // For polynomial of degree (k-1): y = a₀ + a₁x + a₂x² + ... + a_{k-1}x^{k-1}
      const matrix = [];
      const constants = [];

      for (let i = 0; i < k; i++) {
        const x = selectedPoints[i].x;
        const y = selectedPoints[i].y;

        const row = [];
        for (let j = 0; j < k; j++) {
          // Calculate x^j using BigInt
          let xPower = 1n;
          for (let p = 0; p < j; p++) {
            xPower *= x;
          }
          row.push(xPower);
        }

        matrix.push(row);
        constants.push(y);
      }

      //console.log("\nSolving system of equations...");

      const coefficients = gaussianElimination(matrix, constants);

      //console.log("\nPolynomial coefficients:");
      //   for (let i = 0; i < coefficients.length; i++) {
      //     //console.log(`a${i}: ${coefficients[i].toString()}`);
      //   }

      // The constant term is a₀ (coefficient of x⁰)
      const constantTerm = coefficients[0];

      //   console.log(
      //     `\nThe constant term (secret) is: ${constantTerm.toString()}`
      //   );

      // If the constant term is a whole number, return as BigInt, otherwise as string
      if (constantTerm.den === 1n) {
        console.log(`Final answer: ${constantTerm.num}`);
      } else {
        console.log(`Final answer: ${constantTerm.toString()}`);
      }
    });
  } catch (error) {
    console.error("Error:", error.message);
  }
}

// Run the solution
solveShamirSecret();
