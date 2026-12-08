// Dropdown menu — anchored to a trigger button, closes on outside click / ESC
const MENU_ITEM = '<svg viewBox="0 0 24 24"><path d="m5 13 4 4L19 7"/></svg>';

function openMenu(anchor, items, { align = 'end' } = {}) {
    // Close any existing menu
    document.querySelector('.menu-popup')?.remove();

    const rect = anchor.getBoundingClientRect();
    const menu = document.createElement('div');
    menu.className = 'menu-popup';
    menu.setAttribute('role', 'menu');
    menu.style.position = 'fixed';
    menu.style.top = `${rect.bottom + 6}px`;
    menu.style[align === 'end' ? 'right' : 'left'] =
        `${align === 'end' ? window.innerWidth - rect.right : rect.left}px`;

    items.forEach((item, i) => {
        if (item === '-') {
            const sep = document.createElement('div');
            sep.className = 'menu-separator';
            menu.appendChild(sep);
            return;
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `menu-item ${item.danger ? 'danger' : ''}`;
        btn.setAttribute('role', 'menuitem');
        btn.innerHTML = `${item.icon ? `<span class="menu-icon">${item.icon}</span>` : ''}<span>${item.label}</span>`;
        btn.addEventListener('click', () => { closeMenu(); item.onClick?.(); });
        menu.appendChild(btn);
    });

    document.body.appendChild(menu);

    const onDocClick = (e) => {
        if (!menu.contains(e.target) && e.target !== anchor) closeMenu();
    };
    const onEsc = (e) => { if (e.key === 'Escape') closeMenu(); };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);

    // Flip up if it would overflow the viewport
    const menuRect = menu.getBoundingClientRect();
    if (menuRect.bottom > window.innerHeight) {
        menu.style.top = '';
        menu.style.bottom = `${window.innerHeight - rect.top + 6}px`;
    }

    function closeMenu() {
        menu.remove();
        document.removeEventListener('mousedown', onDocClick);
        document.removeEventListener('keydown', onEsc);
    }
    return closeMenu;
}

export const Menu = { open: openMenu };
export default Menu;
