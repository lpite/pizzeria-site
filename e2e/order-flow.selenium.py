"""Selenium E2E demo: visible order-creation flow.

Drives a real (headed) Chrome through:
  main page -> add pizza to cart -> cart page -> checkout page
  -> apply promocode -> fill form -> submit order -> success alert.

Run:  1) node e2e/stub-server.mjs   (http://localhost:4200)
      2) python3 e2e/order-flow.selenium.py
"""
import time

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

BASE_URL = "http://localhost:4200"
PAUSE = 1.0  # seconds to wait after each visible step so you can follow along


def highlight(driver, element):
    driver.execute_script(
        "arguments[0].scrollIntoView({block: 'center'});"
        "arguments[0].style.outline = '3px solid red';",
        element,
    )
    time.sleep(0.4)


def step(driver, description, by, selector, timeout=15):
    element = WebDriverWait(driver, timeout).until(
        EC.element_to_be_clickable((by, selector))
    )
    highlight(driver, element)
    print(f"[click] {description}")
    element.click()
    time.sleep(PAUSE)
    return element


def fill(driver, description, by, selector, value, timeout=15):
    element = WebDriverWait(driver, timeout).until(
        EC.visibility_of_element_located((by, selector))
    )
    highlight(driver, element)
    print(f"[fill] {description}: {value}")
    element.click()
    element.clear()
    element.send_keys(value)
    time.sleep(PAUSE)
    return element


def main():
    options = webdriver.ChromeOptions()
    options.add_argument("--window-size=1280,900")
    driver = webdriver.Chrome(options=options)
    wait = WebDriverWait(driver, 15)
    try:
        driver.get(BASE_URL)

        # Close the city popup if it is shown on first visit.
        try:
            popup = wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, ".popup"))
            )
            if "popup--hidden" not in popup.get_attribute("class"):
                print("[click] close city popup")
                popup.find_element(By.CSS_SELECTOR, ".close_button").click()
                time.sleep(PAUSE)
        except Exception:
            print("[info] no blocking city popup")

        # 1. Add the first pizza to the cart.
        step(driver, "add first pizza to cart", By.CSS_SELECTOR, ".pizza-block .button--add")

        # 2. Open the cart via the header.
        step(driver, "open cart", By.CSS_SELECTOR, ".header__cart a")

        # 3. Go to checkout ("Оплатити зараз").
        step(driver, "go to checkout", By.CSS_SELECTOR, ".pay-btn")

        # 3b. Select a pizzeria: open the delivery popup ("Змінити").
        step(driver, "open pizzeria selection", By.CSS_SELECTOR, ".change_address_button")
        step(
            driver,
            "select first pizzeria",
            By.CSS_SELECTOR,
            ".radio_button_item input",
        )
        # The popup stays open after selection — close it.
        step(
            driver,
            "close pizzeria popup",
            By.XPATH,
            "//h2[contains(., 'Адреси')]/ancestor::div[contains(@class,'popup')]"
            "//button[contains(@class,'close_button')]",
        )
        # Verify the chosen address landed in the checkout form.
        address_value = wait.until(
            EC.presence_of_element_located(
                (By.XPATH, "//span[contains(., 'Адреса піцерії')]/following-sibling::input")
            )
        ).get_attribute("value")
        print(f"[check] checkout address: {address_value}")
        assert "Хрещатик" in address_value, f"unexpected address: {address_value}"

        # 4. Apply promocode SALE10 (stub gives 10% off).
        fill(driver, "promocode", By.CSS_SELECTOR, '.checkout_promo_form input[type="text"]', "SALE10")
        step(driver, "apply promocode", By.XPATH, "//div[contains(@class,'checkout_promo_form')]//button")

        # The app shows alert('Промокод успішно використано!') — accept it to continue.
        promo_alert = wait.until(EC.alert_is_present())
        print(f"[alert] {promo_alert.text}")
        promo_alert.accept()
        time.sleep(PAUSE)

        # 5. Fill in the customer form.
        fill(driver, "customer name", By.CSS_SELECTOR, 'input[formcontrolname="name"]', "Ivan")
        fill(
            driver,
            "phone number",
            By.CSS_SELECTOR,
            'input[formcontrolname="phoneNumber"]',
            "+380991112233",
        )

        # 5b. Fill in credit card details (payment method defaults to 'credit').
        fill(driver, "card number", By.CSS_SELECTOR, 'input[formcontrolname="cardNumber"]', "4111 1111 1111 1111")
        fill(driver, "card expiry", By.CSS_SELECTOR, 'input[formcontrolname="cardExpDate"]', "12/27")
        fill(driver, "card CVC", By.CSS_SELECTOR, 'input[formcontrolname="cardCVC"]', "123")

        # 6. Submit the order.
        step(driver, "submit order", By.XPATH, "//button[contains(., 'Оформити замовлення')]")

        # 7. Success alert from createOrder().
        alert = wait.until(EC.alert_is_present())
        print(f"[alert] {alert.text}")
        alert.accept()
        time.sleep(PAUSE)

        # 8. Cart is cleared, app navigates back home.
        wait.until(EC.url_to_be(BASE_URL + "/"))
        print(f"[done] redirected home, current url: {driver.current_url}")
        driver.save_screenshot("e2e/order-success.png")
        print("[done] screenshot saved to e2e/order-success.png")
        time.sleep(8)  # leave the browser open so you can look around
    finally:
        driver.quit()


if __name__ == "__main__":
    main()
