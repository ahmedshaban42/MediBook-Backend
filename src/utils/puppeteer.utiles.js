import puppeteer from 'puppeteer';
import os from 'os';
import path from 'path';

export const generatePDF = async (html, filename = 'prescription.pdf') => {
    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });
    try {
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: 'networkidle0' });
        const pdfPath = path.join(os.tmpdir(), filename);
        await page.pdf({ path: pdfPath, format: 'A4', printBackground: true });
        console.log(pdfPath);
        return pdfPath;
    } finally {
        await browser.close();
    }
};