/** Skeleton de imágenes: mientras una <img> dentro de [data-skeleton] se descarga, el contenedor muestra un destello. */
document.querySelectorAll<HTMLElement>("[data-skeleton]").forEach((box) => {
  const img = box.querySelector("img");
  if (!img || img.complete) return;
  box.setAttribute("data-loading", "");
  const done = () => box.removeAttribute("data-loading");
  img.addEventListener("load", done, { once: true });
  img.addEventListener("error", done, { once: true });
});
