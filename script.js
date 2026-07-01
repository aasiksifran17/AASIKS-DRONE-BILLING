// Data Storage
let invoices = JSON.parse(localStorage.getItem('invoices')) || [];
let customers = new Set();
let invoiceCounter = parseInt(localStorage.getItem('invoiceCounter')) || 1;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadDashboard();
    updateStats();
    
    // Set today's date as default
    document.getElementById('invoiceDate').valueAsDate = new Date();
    
    // Add event listeners for auto-calculation
    document.addEventListener('input', function(e) {
        if (e.target.classList.contains('price-input') || e.target.classList.contains('quantity-input')) {
            calculateRowTotal(e.target.closest('.service-row'));
            calculateGrandTotal();
        }
    });
    
    // Form submission
    document.getElementById('invoiceForm').addEventListener('submit', saveInvoice);
});

// Page Navigation
function showPage(pageId) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.style.display = 'none';
    });
    
    // Show selected page
    document.getElementById(pageId).style.display = 'block';
    
    // Update nav
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Load data if needed
    if (pageId === 'dashboard') {
        loadDashboard();
        updateStats();
    } else if (pageId === 'invoices') {
        loadAllInvoices();
    }
}

// Dashboard Functions
function updateStats() {
    // Calculate statistics
    customers.clear();
    let totalEarnings = 0;
    
    invoices.forEach(invoice => {
        customers.add(invoice.customerName);
        totalEarnings += invoice.total;
    });
    
    // Update display
    document.getElementById('totalCustomers').textContent = customers.size;
    document.getElementById('totalInvoices').textContent = invoices.length;
    document.getElementById('totalEarnings').textContent = `Rs.${totalEarnings.toFixed(2)}`;
}

function loadDashboard() {
    const recentInvoices = invoices.slice(-5).reverse();
    const tbody = document.getElementById('recentInvoicesList');
    
    if (recentInvoices.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No invoices yet</td></tr>';
        return;
    }
    
    tbody.innerHTML = recentInvoices.map(invoice => `
        <tr>
            <td>#${invoice.id}</td>
            <td>${invoice.customerName}</td>
            <td>${invoice.projectName}</td>
            <td>${formatDate(invoice.date)}</td>
            <td>Rs.${invoice.total.toFixed(2)}</td>
            <td>
                <button class="btn btn-sm btn-dark me-1" onclick="viewInvoice(${invoice.id})">View</button>
                <button class="btn btn-sm btn-primary me-1" onclick="editInvoice(${invoice.id})">Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteInvoice(${invoice.id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

function loadAllInvoices() {
    const tbody = document.getElementById('allInvoicesList');
    
    if (invoices.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No invoices yet</td></tr>';
        return;
    }
    
    tbody.innerHTML = invoices.slice().reverse().map(invoice => `
        <tr>
            <td>#${invoice.id}</td>
            <td>${invoice.customerName}</td>
            <td>${invoice.projectName}</td>
            <td>${formatDate(invoice.date)}</td>
            <td>Rs.${invoice.total.toFixed(2)}</td>
            <td>
                <button class="btn btn-sm btn-dark me-1" onclick="viewInvoice(${invoice.id})">View</button>
                <button class="btn btn-sm btn-primary me-1" onclick="editInvoice(${invoice.id})">Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteInvoice(${invoice.id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Invoice Creation Functions
function addServiceRow() {
    const servicesList = document.getElementById('servicesList');
    const newRow = document.createElement('div');
    newRow.className = 'service-row row mb-3';
    newRow.innerHTML = `
        <div class="col-md-5">
            <input type="text" class="form-control" placeholder="Service Name (Drone Shoot / Editing)" required>
        </div>
        <div class="col-md-3">
            <input type="number" class="form-control price-input" placeholder="Price" min="0" step="0.01" required>
        </div>
        <div class="col-md-2">
            <input type="number" class="form-control quantity-input" placeholder="Qty" min="1" value="1" required>
        </div>
        <div class="col-md-2">
            <input type="text" class="form-control total-input" placeholder="Total" readonly>
            <button type="button" class="btn btn-danger btn-sm mt-2" onclick="removeServiceRow(this)">Remove</button>
        </div>
    `;
    servicesList.appendChild(newRow);
}

function removeServiceRow(button) {
    const row = button.closest('.service-row');
    row.remove();
    calculateGrandTotal();
}

function calculateRowTotal(row) {
    const price = parseFloat(row.querySelector('.price-input').value) || 0;
    const quantity = parseInt(row.querySelector('.quantity-input').value) || 0;
    const total = price * quantity;
    row.querySelector('.total-input').value = total.toFixed(2);
}

function calculateGrandTotal() {
    const rows = document.querySelectorAll('.service-row');
    let grandTotal = 0;
    
    rows.forEach(row => {
        const total = parseFloat(row.querySelector('.total-input').value) || 0;
        grandTotal += total;
    });
    
    document.getElementById('grandTotal').textContent = grandTotal.toFixed(2);
}

function saveInvoice(e) {
    e.preventDefault();
    
    // Get form data
    const customerName = document.getElementById('customerName').value;
    const customerPhone = document.getElementById('customerPhone').value;
    const projectName = document.getElementById('projectName').value;
    const invoiceDate = document.getElementById('invoiceDate').value;
    
    // Get services
    const services = [];
    const rows = document.querySelectorAll('.service-row');
    let total = 0;
    
    rows.forEach(row => {
        const serviceName = row.querySelector('input[placeholder*="Service Name"]').value;
        const price = parseFloat(row.querySelector('.price-input').value) || 0;
        const quantity = parseInt(row.querySelector('.quantity-input').value) || 0;
        const rowTotal = price * quantity;
        
        if (serviceName && price > 0 && quantity > 0) {
            services.push({
                name: serviceName,
                price: price,
                quantity: quantity,
                total: rowTotal
            });
            total += rowTotal;
        }
    });
    
    // Check if editing existing invoice
    const editingId = document.getElementById('invoiceForm').dataset.editingId;
    
    if (editingId) {
        // Update existing invoice
        const invoiceIndex = invoices.findIndex(inv => inv.id == editingId);
        if (invoiceIndex !== -1) {
            invoices[invoiceIndex] = {
                ...invoices[invoiceIndex],
                customerName: customerName,
                customerPhone: customerPhone,
                projectName: projectName,
                date: invoiceDate,
                services: services,
                total: total,
                updatedAt: new Date().toISOString()
            };
            
            localStorage.setItem('invoices', JSON.stringify(invoices));
            alert('Invoice updated successfully!');
        }
        
        // Clear editing state
        delete document.getElementById('invoiceForm').dataset.editingId;
        
    } else {
        // Create new invoice
        const invoice = {
            id: invoiceCounter++,
            customerName: customerName,
            customerPhone: customerPhone,
            projectName: projectName,
            date: invoiceDate,
            services: services,
            total: total,
            createdAt: new Date().toISOString()
        };
        
        // Save to storage
        invoices.push(invoice);
        localStorage.setItem('invoices', JSON.stringify(invoices));
        localStorage.setItem('invoiceCounter', invoiceCounter);
        
        alert('Invoice saved successfully!');
    }
    
    // Reset form
    resetInvoiceForm();
    
    // Update stats
    updateStats();
    
    // Go to dashboard
    showPage('dashboard');
}

function cancelEdit() {
    if (confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
        resetInvoiceForm();
        showPage('dashboard');
    }
}

function resetInvoiceForm() {
    document.getElementById('invoiceForm').reset();
    document.getElementById('invoiceDate').valueAsDate = new Date();
    
    // Reset services to one row
    const servicesList = document.getElementById('servicesList');
    servicesList.innerHTML = `
        <div class="service-row row mb-3">
            <div class="col-md-5">
                <input type="text" class="form-control" placeholder="Service Name (Drone Shoot / Editing)" required>
            </div>
            <div class="col-md-3">
                <input type="number" class="form-control price-input" placeholder="Price" min="0" step="0.01" required>
            </div>
            <div class="col-md-2">
                <input type="number" class="form-control quantity-input" placeholder="Qty" min="1" value="1" required>
            </div>
            <div class="col-md-2">
                <input type="text" class="form-control total-input" placeholder="Total" readonly>
                <button type="button" class="btn btn-danger btn-sm mt-2" onclick="removeServiceRow(this)" style="display: none;">Remove</button>
            </div>
        </div>
    `;
    
    // Reset submit button text
    const submitButton = document.querySelector('#invoiceForm button[type="submit"]');
    submitButton.innerHTML = '<i class="fas fa-save me-2"></i>Save Invoice';
    
    // Clear editing state
    delete document.getElementById('invoiceForm').dataset.editingId;
}

function viewInvoice(invoiceId) {
    const invoice = invoices.find(inv => inv.id === invoiceId);
    if (!invoice) return;
    
    // Show invoice view page
    document.querySelectorAll('.page').forEach(page => {
        page.style.display = 'none';
    });
    document.getElementById('invoice-view').style.display = 'block';
    
    // Generate invoice HTML with plain design for PDF
    const invoiceContent = document.getElementById('invoiceContent').querySelector('.card-body');
    invoiceContent.innerHTML = `
        <div style="background: white; color: black; padding: 20px;">
            <div style="text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px;">
                <h1 style="margin: 0; font-size: 28px; font-weight: bold; color: black;">INVOICE</h1>
                <p style="margin: 5px 0 0 0; font-size: 14px; color: #666;">Professional Drone Services</p>
            </div>
            
            <div style="display: flex; justify-content: space-between; margin-bottom: 30px;">
                <div style="width: 48%;">
                    <h6 style="margin: 0 0 10px 0; font-size: 14px; font-weight: bold; color: black;">FROM:</h6>
                    <p style="margin: 0; font-size: 12px; line-height: 1.4; color: black;">
                        <strong>A A S I K S</strong><br>
                        Phone: [+94 75 944 0067]<br>
                        Email: aasikmohamed782@gmail.com<br>
                        Address: Nintavur,Ampara.
                    </p>
                </div>
                <div style="width: 48%; text-align: right;">
                    <h6 style="margin: 0 0 10px 0; font-size: 14px; font-weight: bold; color: black;">BILL TO:</h6>
                    <p style="margin: 0; font-size: 12px; line-height: 1.4; color: black;">
                        <strong>${invoice.customerName}</strong><br>
                        Phone: ${invoice.customerPhone}<br>
                        Project: ${invoice.projectName}
                    </p>
                </div>
            </div>
            
            <div style="margin-bottom: 30px; font-size: 12px; color: black;">
                <strong>Invoice #:</strong> ${invoice.id}<br>
                <strong>Date:</strong> ${formatDate(invoice.date)}
            </div>
            
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 12px;">
                <thead>
                    <tr style="background: #f5f5f5; border: 1px solid #333;">
                        <th style="border: 1px solid #333; padding: 10px; text-align: left; font-weight: bold;">Service Description</th>
                        <th style="border: 1px solid #333; padding: 10px; text-align: right; font-weight: bold;">Price</th>
                        <th style="border: 1px solid #333; padding: 10px; text-align: right; font-weight: bold;">Quantity</th>
                        <th style="border: 1px solid #333; padding: 10px; text-align: right; font-weight: bold;">Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${invoice.services.map(service => `
                        <tr>
                            <td style="border: 1px solid #333; padding: 10px;">${service.name}</td>
                            <td style="border: 1px solid #333; padding: 10px; text-align: right;">Rs.${service.price.toFixed(2)}</td>
                            <td style="border: 1px solid #333; padding: 10px; text-align: right;">${service.quantity}</td>
                            <td style="border: 1px solid #333; padding: 10px; text-align: right;">Rs.${service.total.toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
                <tfoot>
                    <tr>
                        <td colspan="3" style="border: 1px solid #333; padding: 10px; text-align: right; font-weight: bold;">Grand Total</td>
                        <td style="border: 1px solid #333; padding: 10px; text-align: right; font-weight: bold; font-size: 14px;">Rs.${invoice.total.toFixed(2)}</td>
                    </tr>
                </tfoot>
            </table>
            
            <div style="margin-top: 40px; text-align: center; font-size: 11px; color: #666; border-top: 1px solid #333; padding-top: 20px;">
                <p style="margin: 0;">
                    <strong>TERMS & CONDITIONS:</strong><br>
                    Payment is due within 14 days from invoice date.<br>
                    This is a system-generated document.
                </p>
            </div>
        </div>
    `;
}

function editInvoice(invoiceId) {
    const invoice = invoices.find(inv => inv.id === invoiceId);
    if (!invoice) return;
    
    // Show create invoice page
    document.querySelectorAll('.page').forEach(page => {
        page.style.display = 'none';
    });
    document.getElementById('create-invoice').style.display = 'block';
    
    // Update nav
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    document.querySelector('a[onclick="showPage(\'create-invoice\')"]').classList.add('active');
    
    // Populate form with existing data
    document.getElementById('customerName').value = invoice.customerName;
    document.getElementById('customerPhone').value = invoice.customerPhone;
    document.getElementById('projectName').value = invoice.projectName;
    document.getElementById('invoiceDate').value = invoice.date;
    
    // Clear existing service rows
    const servicesList = document.getElementById('servicesList');
    servicesList.innerHTML = '';
    
    // Add existing services
    invoice.services.forEach((service, index) => {
        const serviceRow = document.createElement('div');
        serviceRow.className = 'service-row row mb-3';
        serviceRow.innerHTML = `
            <div class="col-md-5">
                <input type="text" class="form-control" placeholder="Service Name (Drone Shoot / Editing)" value="${service.name}" required>
            </div>
            <div class="col-md-3">
                <input type="number" class="form-control price-input" placeholder="Price" min="0" step="0.01" value="${service.price}" required>
            </div>
            <div class="col-md-2">
                <input type="number" class="form-control quantity-input" placeholder="Qty" min="1" value="${service.quantity}" required>
            </div>
            <div class="col-md-2">
                <input type="text" class="form-control total-input" placeholder="Total" readonly value="${service.total.toFixed(2)}">
                <button type="button" class="btn btn-danger btn-sm mt-2" onclick="removeServiceRow(this)">Remove</button>
            </div>
        `;
        servicesList.appendChild(serviceRow);
    });
    
    // Calculate grand total
    calculateGrandTotal();
    
    // Store editing invoice ID
    document.getElementById('invoiceForm').dataset.editingId = invoiceId;
    
    // Update form submit button text
    const submitButton = document.querySelector('#invoiceForm button[type="submit"]');
    submitButton.innerHTML = '<i class="fas fa-save me-2"></i>Update Invoice';
}

function deleteInvoice(invoiceId) {
    if (confirm('Are you sure you want to delete this invoice?')) {
        invoices = invoices.filter(inv => inv.id !== invoiceId);
        localStorage.setItem('invoices', JSON.stringify(invoices));
        loadAllInvoices();
        updateStats();
        alert('Invoice deleted successfully!');
    }
}

// PDF Download Function
function downloadPDF() {
    const { jsPDF } = window.jspdf;
    const element = document.getElementById('invoiceContent');
    
    // Check if invoiceContent is visible and has content
    if (!element || element.offsetParent === null || !element.querySelector('.card-body')?.innerHTML.trim()) {
        alert('Please save the invoice first before downloading PDF.');
        return;
    }
    
    html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: element.scrollWidth,
        height: element.scrollHeight
    }).then(canvas => {
        const imgData = canvas.toDataURL('image/png', 1.0);
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });
        
        const imgWidth = 210;
        const pageHeight = 297;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, 'FAST');
        heightLeft -= pageHeight;

        while (heightLeft >= 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, 'FAST');
            heightLeft -= pageHeight;
        }

        pdf.save(`invoice_${Date.now()}.pdf`);
    }).catch(error => {
        console.error('PDF generation error:', error);
        alert('Error generating PDF. Please try again.');
    });
}

// Utility Functions
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}
