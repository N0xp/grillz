/**
 * Grillz — main.js
 * Shared utilities: auth check, navbar updates, toast notifications, logout
 */

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

$(document).ready(function () {
    loadNavbar();

    $(document).on('click', '#navLogout', function (e) {
        e.preventDefault();
        $.post('/api/auth/logout', function () {
            showToast('Logged out successfully.', 'success');
            setTimeout(() => window.location.href = 'index.html', 800);
        });
    });
});

function loadNavbar() {
    const navbarPlaceholder = document.getElementById('navbar-placeholder');
    if (navbarPlaceholder) {
        $.get('/navbar.html', function (html) {
            navbarPlaceholder.innerHTML = html;
            const currentPage = window.location.pathname.split('/').pop() || 'index.html';
            $(`#mainNavbar .nav-link[href="${currentPage}"]`).addClass('active');
            checkAuth();
        }).fail(function () {
            checkAuth();
        });
    } else {
        checkAuth();
    }
}

function checkAuth() {
    $.get('/api/auth/check', function (data) {
        if (data.loggedIn) {
            window.currentUser = data.user;
            $('#navLogin, #navRegister').addClass('d-none');
            $('#navDashboard, #navCart, #navUser').removeClass('d-none');
            $('#navUserName').text(escapeHtml(data.user.name));

            if (data.user.is_admin && $('#navAdmin').length === 0) {
                $('#navUser .dropdown-menu').prepend('<li><a class="dropdown-item text-danger fw-bold" id="navAdmin" href="admin.html"><i class="bi bi-shield-lock"></i> Admin Dashboard</a></li><li><hr class="dropdown-divider"></li>');
            }

            updateCartBadge();
        } else {
            $('#navLogin, #navRegister').removeClass('d-none');
            $('#navDashboard, #navCart, #navUser').addClass('d-none');
        }
    });
}

function updateCartBadge() {
    $.get('/api/cart', function (items) {
        const count = items.reduce((sum, i) => sum + i.quantity, 0);
        if (count > 0) {
            $('#cartBadge').text(count).show();
        } else {
            $('#cartBadge').hide();
        }
    }).fail(function () {
        $('#cartBadge').hide();
    });
}

function showToast(message, type = 'info') {
    const bgClass = {
        success: 'bg-success',
        danger: 'bg-danger',
        warning: 'bg-warning',
        info: 'bg-primary'
    }[type] || 'bg-primary';

    const icon = {
        success: 'bi-check-circle',
        danger: 'bi-x-circle',
        warning: 'bi-exclamation-triangle',
        info: 'bi-info-circle'
    }[type] || 'bi-info-circle';

    const safeMessage = escapeHtml(message);

    const toastHtml = `
    <div class="toast align-items-center text-white ${bgClass} border-0 mb-2" role="alert" style="min-width:280px">
      <div class="d-flex">
        <div class="toast-body">
          <i class="bi ${icon} me-2"></i>${safeMessage}
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>
    </div>`;

    const $toast = $(toastHtml);
    $('#toastContainer').append($toast);
    const bsToast = new bootstrap.Toast($toast[0], { delay: 3000 });
    bsToast.show();
    $toast.on('hidden.bs.toast', function () { $(this).remove(); });
}

function requireLogin(callback) {
    $.get('/api/auth/check', function (data) {
        if (data.loggedIn) {
            callback(data.user);
        } else {
            showToast('Please log in to access this page.', 'warning');
            setTimeout(() => window.location.href = 'login.html', 1000);
        }
    });
}

function orderStatusBadge(status) {
    const map = {
        pending:   '<span class="badge badge-pending">Pending</span>',
        preparing: '<span class="badge badge-preparing">Preparing</span>',
        ready:     '<span class="badge badge-ready">Ready</span>',
        delivered: '<span class="badge bg-success">Delivered</span>',
        cancelled: '<span class="badge bg-danger">Cancelled</span>'
    };
    return map[status] || `<span class="badge bg-secondary">${escapeHtml(status)}</span>`;
}
