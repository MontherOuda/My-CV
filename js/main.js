$(document).ready(function(){

const $body = $("body");
const $themeToggle = $("#theme-toggle");
const $backToTop = $("#backToTop");
const $nav = $("nav");

// 1. Theme Configuration
const savedTheme = localStorage.getItem("cv-theme");
if (savedTheme === "light") {
    $body.addClass("light-mode");
}

function updateThemeButtonIcon() {
    const $icon = $themeToggle.find("i");
    if ($body.hasClass("light-mode")) {
        $icon.attr("class", "fa-solid fa-sun");
    } else {
        $icon.attr("class", "fa-solid fa-moon");
    }
}

updateThemeButtonIcon();

$themeToggle.on("click", function () {
    $body.toggleClass("light-mode");
    localStorage.setItem("cv-theme", $body.hasClass("light-mode") ? "light" : "dark");
    updateThemeButtonIcon();
});

// 2. Mobile Menu Toggling
$(".toggle").on("click", function () {
    $("nav .nav-links").toggleClass("mobile-active");
});

// Close mobile menu on clicking a link
$("nav .nav-links a").on("click", function () {
    $("#checkbox").prop("checked", false);
    $("nav .nav-links").removeClass("mobile-active");
});

// 3. Sticky Navigation Header
function checkHeaderScroll() {
    if ($(window).scrollTop() > 20) {
        $nav.addClass("scrolled");
    } else {
        $nav.removeClass("scrolled");
    }
}

$(window).on("scroll", checkHeaderScroll);
checkHeaderScroll();

// 4. Back To Top
$backToTop.on("click", function () {
    $("html, body").animate({ scrollTop: 0 }, 500);
});

$(window).on("scroll", function () {
    if ($(this).scrollTop() > 300) {
        $backToTop.fadeIn(200).css("display", "flex");
    } else {
        $backToTop.fadeOut(200);
    }
});

// 5. Portfolio Filtering
const categoryMap = {
    "all": "all",
    "web-development": "Web Development",
    "ui-ux": "UI/UX Design",
    "web-design": "Web Design"
};

$(".portfolio .nav ul li").on("click", function () {
    const filter = $(this).attr("data-filter");
    
    // Switch active filter design pill
    $(".portfolio .nav ul li").removeClass("active");
    $(this).addClass("active");
    
    // Filter boxes
    $(".proto-img .box").each(function () {
        const work = $(this).attr("data-work");
        if (filter === "all" || work === categoryMap[filter]) {
            $(this).parent().fadeIn(300); // Fade wrapper column
        } else {
            $(this).parent().fadeOut(300);
        }
    });
});

// 6. ScrollSpy (Active nav indicator mapping)
const $sections = $("header, section, footer");
const $navLinks = $("nav .nav-links li");

function scrollSpy() {
    const scrollPos = $(window).scrollTop() + 120; // sticky header buffer offset
    
    $sections.each(function () {
        const id = $(this).attr("id");
        if (!id) return;
        
        const top = $(this).offset().top;
        const bottom = top + $(this).outerHeight();
        
        if (scrollPos >= top && scrollPos <= bottom) {
            $navLinks.removeClass("active");
            $navLinks.find(`a[href="#${id}"]`).parent().addClass("active");
        }
    });
}

$(window).on("scroll resize", scrollSpy);
scrollSpy();

// 7. Scroll Reveal Transitions
const $revealTargets = $("section, .srv, .box, .contact, .drop, .footer-bottom");
$revealTargets.each(function (index) {
    $(this)
        .addClass("reveal-item")
        .css("--reveal-delay", (index % 8) * 80 + "ms");
});

function revealOnScroll() {
    const triggerPoint = $(window).scrollTop() + $(window).height() - 80;

    $revealTargets.each(function () {
        const $element = $(this);
        if ($element.offset().top < triggerPoint) {
            $element.addClass("reveal-visible");
        }
    });
}

$(window).on("scroll resize", revealOnScroll);
revealOnScroll();

});


