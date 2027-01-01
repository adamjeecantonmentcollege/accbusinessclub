(function () {
  'use strict';

  function getBackendUrl() {
    if (typeof BACKEND !== "undefined" && BACKEND) return String(BACKEND).replace(/\/$/, "");
    if (typeof window !== "undefined" && window.BACKEND) return String(window.BACKEND).replace(/\/$/, "");
    return "";
  }

  function resolveImageUrl(img) {
    if (!img) return "";
    var s = String(img).trim();
    if (s.startsWith("members/")) {
      var base = getBackendUrl();
      return (base ? base : "") + "/api/images/" + s;
    }
    return s;
  }

  

  document.addEventListener('DOMContentLoaded', async function () {
    var container = document.getElementById('alumni-grid');
    var tabsEl    = document.getElementById('alumni-tabs');
    if (!container) return;

    var isHomepage = container.hasAttribute('data-homepage');
    var alumniData, sortedYears;

    var base = getBackendUrl();
    var apiUrl = base ? base + "/api/public/members?panel=alumni" : "/alumni.json";

    try {
      var res = await fetch(apiUrl);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      alumniData = await res.json();
    } catch (e) {
      // Fallback to local json if backend request fails
      try {
        var fallbackRes = await fetch('/alumni.json');
        if (!fallbackRes.ok) throw new Error('Fallback failed');
        alumniData = await fallbackRes.json();
      } catch (fallbackErr) {
        container.innerHTML = '<p style="color:rgba(255,255,255,0.3);text-align:center;padding:40px 0;">Could not load alumni data.</p>';
        return;
      }
    }

    var grouped = {};
    alumniData.forEach(function (m) {
      var yr = m.year ? String(m.year) : "Alumni";
      if (!grouped[yr]) grouped[yr] = [];
      grouped[yr].push(m);
    });

    sortedYears = Object.keys(grouped).sort(function (a, b) { return Number(b) - Number(a); });

    if (isHomepage) {
      // Homepage: show only 3, no year tabs
      var flat = [];
      sortedYears.forEach(function (year) {
        var items = grouped[year].slice().sort(function (a, b) { return a.sort_order - b.sort_order; });
        flat = flat.concat(items);
      });
      renderGrid(flat.slice(0, 3));
      if (window.initStagger) initStagger(container);
      return;
    }

    if (tabsEl) {
      tabsEl.innerHTML = '';
      sortedYears.forEach(function (year, i) {
        var btn = document.createElement('button');
        btn.className = 'year-tab' + (i === 0 ? ' active' : '');
        btn.textContent = year;
        btn.setAttribute('data-year', year);
        btn.addEventListener('click', function () {
          var act = tabsEl.querySelector('.year-tab.active');
          if (act) act.classList.remove('active');
          btn.classList.add('active');
          renderGrid(grouped[year]);
        });
        tabsEl.appendChild(btn);
      });
    }

    renderGrid(grouped[sortedYears[0]]);

    function renderGrid(members) {
      members.sort(function (a, b) { return a.sort_order - b.sort_order; });
      container.memberData = members;

      container.innerHTML = members.map(function (m, index) {
        var initials = getInitials(m.name);
        var rawImg = m.image || m.image_url;
        var resolvedSrc = resolveImageUrl(rawImg);
        var imgHtml;
        if (resolvedSrc) {
          imgHtml = '<img class="member-img" src="' + escapeAttr(resolvedSrc) + '" alt="' + escapeAttr(m.name) + '" loading="lazy">';
        } else {
          imgHtml = '';
        }

        var roleText = m.role || m.panel_name || "";
        return '<div class="member-card alumni-card" data-member-index="' + index + '" style="cursor: pointer;">' +
          '<div class="member-img-wrapper">' +
          '<div class="member-placeholder"><span class="member-initials">' + escapeHtml(initials) + '</span></div>' +
          imgHtml +
          '</div>' +
          '<div class="member-card-text">' +
          '<h3 class="member-name">' + escapeHtml(m.name) + '</h3>' +
          '<p class="member-role">' + escapeHtml(roleText) + '</p>' +
          '</div></div>';
      }).join('');

      setupCardClicks(container);

      // Handle image load errors – hide broken images to reveal placeholder
      var imgs = container.querySelectorAll('.member-img');
      var i;
      for (i = 0; i < imgs.length; i++) {
        imgs[i].addEventListener('error', function () {
          this.style.display = 'none';
        });
        // If image already errored before listener attached
        if (imgs[i].complete && imgs[i].naturalWidth === 0) {
          imgs[i].style.display = 'none';
        }
      }
    }

    function setupCardClicks(container) {
      container.addEventListener("click", function (e) {
        var card = e.target.closest(".member-card");
        if (!card) return;
        var index = card.getAttribute("data-member-index");
        if (index === null || index === undefined) return;
        var member = container.memberData[index];
        if (member) {
          window.openProfileModal(member, true);
        }
      });
    }

    function getInitials(name) {
      return name.split(' ').map(function (w) { return w.charAt(0); }).join('').substring(0, 2).toUpperCase();
    }

    function escapeHtml(str) {
      var d = document.createElement('div');
      d.appendChild(document.createTextNode(str));
      return d.innerHTML;
    }

    function escapeAttr(str) {
      return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
  });

  /* --- MODAL LOGIC INJECTION --- */
  if (!window.openProfileModal) {
    window.openProfileModal = function (member, isAlumni) {
      var modal = document.getElementById("profile-detail-modal");
      if (!modal) {
        modal = document.createElement("div");
        modal.id = "profile-detail-modal";
        modal.className = "profile-detail-modal";
        modal.innerHTML = 
          '<div class="profile-modal-backdrop"></div>' +
          '<div class="profile-modal-container">' +
            '<button class="profile-modal-close" aria-label="Close modal">×</button>' +
            '<div class="profile-modal-card-wrapper">' +
              '<button class="profile-info-btn" aria-label="Toggle Details">' +
                '<svg class="info-svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>' +
                '<svg class="back-svg" viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>' +
              '</button>' +
              '<div class="profile-modal-card">' +
                '<div class="profile-card-front">' +
                  '<div class="profile-card-img-container">' +
                    '<img class="profile-card-img" src="" alt="">' +
                  '</div>' +
                  '<div class="profile-card-text">' +
                    '<h2 class="profile-front-name"></h2>' +
                    '<p class="profile-front-role"></p>' +
                  '</div>' +
                '</div>' +
                '<div class="profile-card-back">' +
                  '<div class="profile-card-batch"></div>' +
                  '<div class="profile-card-scrollable"></div>' +
                  
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>';
        document.body.appendChild(modal);

        var closeBtn = modal.querySelector(".profile-modal-close");
        var backdrop = modal.querySelector(".profile-modal-backdrop");
        var infoBtn = modal.querySelector(".profile-info-btn");
        var wrapper = modal.querySelector(".profile-modal-card-wrapper");
        var setBackgroundInteractions = function (allow) {
          var pointerVal = allow ? "" : "none";
          var selectors = [".scroll-container", ".page-header", ".page-content", ".navbar", ".site-footer"];
          for (var i = 0; i < selectors.length; i++) {
            var el = document.querySelector(selectors[i]);
            if (el) el.style.pointerEvents = pointerVal;
          }
        };

        var closeModal = function () {
          modal.classList.remove("active");
          document.body.style.overflow = "";
          document.documentElement.style.overflow = "";
          var scrollContainer = document.querySelector(".scroll-container");
          if (scrollContainer) {
            scrollContainer.style.overflowY = "";
          }
          setBackgroundInteractions(true);
          setTimeout(function () {
            wrapper.classList.remove("flipped-state");
          }, 400);
        };

        closeBtn.addEventListener("click", closeModal);
        backdrop.addEventListener("click", closeModal);
        infoBtn.addEventListener("click", function () {
          wrapper.classList.toggle("flipped-state");
        });

        modal.addEventListener("click", function (e) {
          // Close when clicking outside the card wrapper / close button
          if (!e.target.closest('.profile-modal-card-wrapper') && !e.target.closest('.profile-modal-close')) {
            closeModal();
          }
        });

        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && modal.classList.contains("active")) {
            closeModal();
          }
        });

        // Touch/scroll locking on backdrop and background
        modal.addEventListener("touchmove", function (e) {
          var scrollable = e.target.closest(".profile-card-scrollable");
          if (scrollable) {
            var scrollTop = scrollable.scrollTop;
            var scrollHeight = scrollable.scrollHeight;
            var clientHeight = scrollable.clientHeight;
            var contentHeight = scrollHeight - clientHeight;
            
            if (contentHeight <= 0) {
              e.preventDefault();
              return;
            }
            
            var touch = e.touches[0] || e.changedTouches[0];
            var isSwipingDown = touch.clientY > (scrollable.lastTouchY || 0);
            scrollable.lastTouchY = touch.clientY;
            
            if (scrollTop <= 0 && isSwipingDown) {
              e.preventDefault();
            } else if (scrollTop >= contentHeight && !isSwipingDown) {
              e.preventDefault();
            }
          } else {
            e.preventDefault();
          }
        }, { passive: false });

        modal.addEventListener("touchstart", function (e) {
          var scrollable = e.target.closest(".profile-card-scrollable");
          if (scrollable && e.touches.length > 0) {
            scrollable.lastTouchY = e.touches[0].clientY;
          }
        }, { passive: true });
      }

      var name = member.name || "";
      var role = member.role || member.panel_name || "";
      var rawImg = member.image || member.image_url || "";
      var image = resolveImageUrl(rawImg);
      
      var initials = name.split(" ").map(function (w) { return w.charAt(0); }).join("").substring(0, 2).toUpperCase();
      var escapedInitials = encodeURIComponent(initials);

      if (!image) {
        image = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect fill='%231a1f2e' width='400' height='400'/%3E%3Ctext fill='%234a5568' font-size='120' x='200' y='220' text-anchor='middle' font-family='Inter,sans-serif'%3E" + escapedInitials + "%3C/text%3E%3C/svg%3E";
      }

      var imgEl = modal.querySelector(".profile-card-img");
      imgEl.src = image;
      imgEl.alt = name;
      imgEl.onerror = function () {
        this.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect fill='%231a1f2e' width='400' height='400'/%3E%3Ctext fill='%234a5568' font-size='120' x='200' y='220' text-anchor='middle' font-family='Inter,sans-serif'%3E" + escapedInitials + "%3C/text%3E%3C/svg%3E";
      };

      modal.querySelector(".profile-front-name").textContent = name;
      modal.querySelector(".profile-front-role").textContent = role;

      var scrollable = modal.querySelector(".profile-card-scrollable");
      scrollable.innerHTML = generateProfileDetailsHTML(member, isAlumni);
      scrollable.scrollTop = 0;

      var batchEl = modal.querySelector(".profile-card-batch");
      if (batchEl) {
        if (isAlumni && member.year) {
          batchEl.textContent = member.year;
          batchEl.style.display = "block";
        } else {
          batchEl.textContent = "";
          batchEl.style.display = "none";
        }
      }

      
      modal.querySelector(".profile-modal-card-wrapper").classList.remove("flipped-state");
      modal.classList.add("active");
      
      // Lock scrolling on body and bento scroll container
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      var scrollContainer = document.querySelector(".scroll-container");
      if (scrollContainer) {
        scrollContainer.style.overflowY = "hidden";
      }
      setBackgroundInteractions(false);
    };

    function generateProfileDetailsHTML(member, isAlumni) {
      var html = "";
      
      html += '<div class="profile-modal-details-header">';
      html += '  <h2 class="profile-detail-name">' + escapeHtml(member.name || "") + '</h2>';
      var designation = member.role || member.panel_name || "";
      if (designation) {
        html += '  <p class="profile-detail-role">' + escapeHtml(designation) + '</p>';
      }
      if (member.year && !isAlumni) {
        html += '  <p class="profile-detail-year">Batch: ' + escapeHtml(member.year) + '</p>';
      }
      html += '</div>';

      if (member.quote) {
        html += '<div class="profile-detail-quote">';
        html += '  <span class="quote-mark">“</span>';
        html += '  <p>' + escapeHtml(member.quote) + '</p>';
        html += '</div>';
      }

      return html;
    }

    function escapeHtml(str) {
      var d = document.createElement("div");
      d.appendChild(document.createTextNode(str));
      return d.innerHTML;
    }

    function escapeAttr(str) {
      return String(str).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }
  }
})();
