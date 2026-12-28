import "@testing-library/jest-dom/vitest";
import { changerLangue } from "../lib/langue";

// jsdom ne sait pas ouvrir une boîte de dialogue
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};

beforeEach(() => changerLangue("fr"));
