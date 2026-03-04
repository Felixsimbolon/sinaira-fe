<script setup lang="ts">
import Typography from './components/common/Typography.vue';
import Button from './components/ui/button/Button.vue';
</script>

<template>
  <header>


    <div class="flex flex-col items-center">
      <div >

      </div>
      <Typography :variant="'h1'" :color="'text-primary-700'">
        H1
      </Typography>
      <Typography :variant="'b1'">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Curabitur pulvinar, sapien ut feugiat porta, tortor ante dictum lacus, lacinia commodo nibh ex eu nunc. Nullam ac congue augue. Donec quis nisl dictum, blandit massa ac, auctor velit. Aliquam iaculis vitae metus id sodales. Vestibulum bibendum ultricies lorem sit amet rutrum. Nulla facilisi. Nam accumsan pretium lacus, a dictum neque. Vivamus eget purus et lectus euismod molestie vel ac lectus. Fusce posuere, turpis ac cursus hendrerit, augue dolor egestas nunc, sit amet viverra velit dolor at nibh.
        Etiam mi nibh, tristique aliquet dignissim a, condimentum hendrerit nisl. Proin quis vehicula diam, eget suscipit libero. Donec orci diam, sodales ut facilisis ut, blandit ac risus. Pellentesque lobortis cursus arcu non facilisis. Cras imperdiet consequat nibh quis dictum. Aenean imperdiet mauris nec tempor tincidunt. Quisque euismod vehicula diam, sit amet gravida orci varius ac. Vestibulum vitae turpis vitae felis vulputate dapibus. Aenean at nisl at nulla eleifend auctor non et diam. Cras ipsum arcu, fermentum at rutrum et, consequat a est. Aliquam iaculis malesuada dolor, sed interdum arcu dignissim sit amet. Etiam molestie ut purus non vehicula.
      </Typography>

      <div class="flex flex-row items-center gap-10">
        <Button class=" ">
          Default
        </Button>
        <Button class=" "  disabled>
          Default Disabled
        </Button>
        <Button class=" " :variant="'outline'">
          Outline
        </Button>
        <Button class=" "  disabled :variant="'outline'">
          Outline Disabled
        </Button>
      </div>
    </div>
  </header>

</template>

<style scoped>
header {
  line-height: 1.5;
  max-height: 100vh;
}

.logo {
  display: block;
  margin: 0 auto 2rem;
}

nav {
  width: 100%;
  font-size: 12px;
  text-align: center;
  margin-top: 2rem;
}

nav a.router-link-exact-active {
  color: var(--color-text);
}

nav a.router-link-exact-active:hover {
  background-color: transparent;
}

nav a {
  display: inline-block;
  padding: 0 1rem;
  border-left: 1px solid var(--color-border);
}

nav a:first-of-type {
  border: 0;
}

@media (min-width: 1024px) {
  header {
    display: flex;
    place-items: center;
    padding-right: calc(var(--section-gap) / 2);
  }

  .logo {
    margin: 0 2rem 0 0;
  }

  header .wrapper {
    display: flex;
    place-items: flex-start;
    flex-wrap: wrap;
  }

  nav {
    text-align: left;
    margin-left: -1rem;
    font-size: 1rem;

    padding: 1rem 0;
    margin-top: 1rem;
  }
}
</style>
