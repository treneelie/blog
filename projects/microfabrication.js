const pdfUrl = "../images/projects/microfabrication/Microfabrication.pdf";
const readerStatus = document.getElementById("reader-status");
const previousButton = document.getElementById("previous-page");
const nextButton = document.getElementById("next-page");
const leftCanvas = document.getElementById("left-page");
const rightCanvas = document.getElementById("right-page");

let pdfDocument;
let currentPage = 1;
let isChangingPage = false;

function updateControls() {
    previousButton.disabled = isChangingPage || currentPage <= 1;
    nextButton.disabled = isChangingPage || !pdfDocument || currentPage >= pdfDocument.numPages;
}

async function renderPage(pageNumber, canvas) {
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);

    if (pageNumber < 1 || pageNumber > pdfDocument.numPages) {
        canvas.width = 0;
        canvas.height = 0;
        return;
    }

    const bounds = canvas.parentElement.getBoundingClientRect();
    if (bounds.width === 0 || bounds.height === 0) {
        canvas.width = 0;
        canvas.height = 0;
        return;
    }

    const page = await pdfDocument.getPage(pageNumber);
    const baseViewport = page.getViewport({ scale: 1 });
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const scale = Math.min(
        (bounds.width * pixelRatio) / baseViewport.width,
        (bounds.height * pixelRatio) / baseViewport.height,
    );
    const viewport = page.getViewport({ scale });

    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: context, viewport }).promise;
}

async function renderSpread() {
    try {
        await Promise.all([
            renderPage(currentPage - 1, leftCanvas),
            renderPage(currentPage, rightCanvas),
        ]);
        const firstVisiblePage = currentPage > 1 ? currentPage - 1 : currentPage;
        readerStatus.textContent = firstVisiblePage === currentPage
            ? `Page ${currentPage} sur ${pdfDocument.numPages}`
            : `Pages ${firstVisiblePage}–${currentPage} sur ${pdfDocument.numPages}`;
    } catch (error) {
        readerStatus.textContent = "Unable to display this page. Open the PDF directly using the link above.";
        console.error("PDF page rendering failed:", error);
    }
}

async function changePage(direction) {
    if (isChangingPage || !pdfDocument) {
        return;
    }

    const targetPage = currentPage + direction;
    if (targetPage < 1 || targetPage > pdfDocument.numPages) {
        return;
    }

    isChangingPage = true;
    updateControls();

    try {
        currentPage = targetPage;
        await renderSpread();
    } finally {
        isChangingPage = false;
        updateControls();
    }
}

previousButton.addEventListener("click", () => changePage(-1));
nextButton.addEventListener("click", () => changePage(1));

document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLButtonElement) {
        return;
    }

    if (event.key === "ArrowLeft") {
        event.preventDefault();
        changePage(-1);
    } else if (event.key === "ArrowRight") {
        event.preventDefault();
        changePage(1);
    }
});

async function loadPdf() {
    if (!window.pdfjsLib) {
        readerStatus.textContent = "The reader could not start. Open the PDF directly using the link above.";
        return;
    }

    try {
        pdfjsLib.GlobalWorkerOptions.workerSrc =
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        const loadingTask = pdfjsLib.getDocument({
            url: pdfUrl,
            disableAutoFetch: true,
            disableStream: true,
        });
        pdfDocument = await loadingTask.promise;
        await renderSpread();
        updateControls();
    } catch (error) {
        readerStatus.textContent = "The report could not be loaded. Open the PDF directly using the link above.";
        console.error("PDF loading failed:", error);
    }
}

loadPdf();
