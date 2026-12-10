import type { Matrix3D } from "rematrix";
import {
  identity,
  multiply,
  perspective,
  translate,
  translate3d,
  rotateY,
  toString,
} from "rematrix";

/** Mutable 4x4 transform matrix; thin wrapper over rematrix (kept for numerically identical results). */
export class Matrix {
  m: Matrix3D;

  constructor(arg?: Matrix | Matrix3D) {
    if (arg) {
      this.m = [...(Array.isArray(arg) ? arg : arg.m)] as Matrix3D;
    } else {
      this.m = identity();
    }
  }

  clone(): Matrix {
    return new Matrix(this);
  }

  multiply(m: Matrix3D): void {
    this.m = multiply(this.m, m);
  }

  perspective(d: number): void {
    this.multiply(perspective(d));
  }

  /** Project an x coordinate through the matrix (used for the page bounding box). */
  transformX(x: number): number {
    return (x * this.m[0]! + this.m[12]!) / (x * this.m[3]! + this.m[15]!);
  }

  translate(x: number, y?: number): void {
    this.multiply(translate(x, y));
  }

  translate3d(x: number, y: number, z: number): void {
    this.multiply(translate3d(x, y, z));
  }

  rotateY(deg: number): void {
    this.multiply(rotateY(deg));
  }

  toString(): string {
    return toString(this.m);
  }
}
