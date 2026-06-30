
$(document).ready(function(){

const $body = $("body");
const $themeToggle = $("#theme-toggle");
const $backToTop = $("#backToTop");

const savedTheme = localStorage.getItem("cv-theme");
if (savedTheme === "light") {
    $body.addClass("light-mode");
}

function updateThemeButtonText() {
    if ($body.hasClass("light-mode")) {
        $themeToggle.text("Dark Mode");
    } else {
        $themeToggle.text("Light Mode");
    }
}

updateThemeButtonText();

$themeToggle.on("click", function () {
    $body.toggleClass("light-mode");
    localStorage.setItem("cv-theme", $body.hasClass("light-mode") ? "light" : "dark");
    updateThemeButtonText();
});

$(".toggle").click(function () {
    $("header nav ul").slideToggle();
});

$backToTop.on("click", function () {
    $("html, body").animate({ scrollTop: 0 }, 500);
});

$(window).on("scroll", function () {
    if ($(this).scrollTop() > 250) {
        $backToTop.fadeIn(200);
    } else {
        $backToTop.fadeOut(200);
    }
});

const $revealTargets = $("section, .srv, .box, .contact, .drop, .footer-bottom");
$revealTargets.each(function (index) {
    $(this)
        .addClass("reveal-item")
        .css("--reveal-delay", (index % 8) * 70 + "ms");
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


