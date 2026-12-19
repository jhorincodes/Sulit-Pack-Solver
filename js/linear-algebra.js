/**
 * linear-algebra.js
 * A small linear-algebra toolkit written from scratch (no libraries).
 * It contains only the operations Pabili needs:
 *   Vector: dot product, norm, cosine similarity
 *   Matrix: transpose, matrix-vector multiplication
 */
(function (Pabili) {
  "use strict";

  /** Norms smaller than this are treated as zero (avoids dividing by ~0). */
  const EPSILON = 1e-9;

  class Vector {
    constructor(values) {
      this.values = values.map(Number);
    }

    get size() {
      return this.values.length;
    }

    /** x · y = x1*y1 + x2*y2 + ... + xn*yn */
    dot(other) {
      if (other.size !== this.size) {
        throw new Error("Vector sizes must match");
      }
      return this.values.reduce((sum, x, i) => sum + x * other.values[i], 0);
    }

    /** ‖x‖ = √(x · x) */
    norm() {
      return Math.sqrt(this.dot(this));
    }

    /** cos θ = (x · y) / (‖x‖ ‖y‖). Returns 0 if either vector is (nearly) zero. */
    cosine(other) {
      const denominator = this.norm() * other.norm();
      return denominator < EPSILON ? 0 : this.dot(other) / denominator;
    }
  }

  class Matrix {
    /** @param {number[][]} rows  array of equal-length rows */
    constructor(rows) {
      this.rows = rows;
    }

    /** Aᵀ: entry (j, i) of the result is entry (i, j) of A. */
    transpose() {
      const columns = this.rows[0].map((_, j) => this.rows.map((row) => row[j]));
      return new Matrix(columns);
    }

    /** A·x: entry i of the result is (row i of A) · x. */
    multiplyVector(x) {
      return new Vector(this.rows.map((row) => new Vector(row).dot(x)));
    }
  }

  Pabili.LinearAlgebra = { Vector, Matrix };
})((window.Pabili = window.Pabili || {}));
