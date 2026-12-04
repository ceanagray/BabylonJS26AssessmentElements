
export default function createStartGui(
  canvas: HTMLCanvasElement,
  changeScene: (index: number) => void,
) {
  const container = document.createElement("div");

  container.style.position = "absolute";
  container.style.bottom = "12px";
  container.style.left = "50%";
  container.style.transform = "translateX(-50%)";
  container.style.display = "flex";
  container.style.gap = "12px";
  container.style.zIndex = "1000";

  function createButton(
    text: string,
    index: number,
    background: string,
  ) {
    const button = document.createElement("button");

    button.textContent = text;
    button.style.width = "110px";
    button.style.height = "42px";
    button.style.borderRadius = "12px";
    button.style.border = "2px solid #333333";
    button.style.background = background;
    button.style.color = "#333333";
    button.style.fontSize = "16px";
    button.style.fontWeight = "bold";
    button.style.cursor = "pointer";

    button.addEventListener("click", () => {
      console.log("Button clicked:", text);
      changeScene(index);
    });

    container.appendChild(button);
  }

  createButton("SCENE 1", 0, "#65C98A");
  createButton("SCENE 2", 1, "#FFFFFF");

  canvas.parentElement?.appendChild(container);

  return container;
}
